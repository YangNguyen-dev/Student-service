package com.example.student_service.services.room;

import com.example.student_service.dtos.room.RoomDtos.ChangeRequestCreate;
import com.example.student_service.dtos.room.RoomDtos.ChangeRequestResponse;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.RoomChangeRequestRepository;
import com.example.student_service.repositories.ScheduleRepository;
import com.example.student_service.repositories.UserRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

/**
 * Đề xuất đổi phòng của GV cho tiết mình dạy. Khi còn PENDING TKB không đổi.
 * Khi duyệt: nếu phòng hiện tại của tiết khác phòng lúc gửi (đề xuất lỗi thời) thì không duyệt được.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class RoomChangeRequestService {

    RoomChangeRequestRepository requestRepository;
    ScheduleRepository scheduleRepository;
    UserRepository userRepository;
    RoomAvailabilityService availability;
    ScheduleRoomService scheduleRoomService;
    AccessService accessService;
    AuditService auditService;
    NotificationServiceImp notificationService;

    @Transactional
    public ChangeRequestResponse create(Long teacherUserId, ChangeRequestCreate req) {
        Teacher teacher = accessService.requireTeacher(teacherUserId);
        if (req == null || req.scheduleId() == null || req.toRoomId() == null) throw new ApiException(ErrorCode.INVALID_REQUEST);
        if (req.reason() == null || req.reason().isBlank()) throw new ApiException(ErrorCode.REASON_REQUIRED);
        Schedule schedule = scheduleRepository.findById(req.scheduleId())
                .orElseThrow(() -> new ApiException(ErrorCode.SCHEDULE_NOT_FOUND));
        if (schedule.getTeacher() == null || !schedule.getTeacher().getId().equals(teacher.getId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, "Chỉ được đề xuất đổi phòng cho tiết mình dạy");
        }
        if (ScheduleRoomService.CEREMONY.equals(schedule.getScheduleType())) throw new ApiException(ErrorCode.ROOM_NOT_REQUIRED);
        if (requestRepository.existsBySchedule_ScheduleIdAndStatus(schedule.getScheduleId(), RoomChangeRequest.Status.PENDING)) {
            throw new ApiException(ErrorCode.INVALID_STATUS, "Tiết này đã có đề xuất đổi phòng đang chờ duyệt");
        }
        Room toRoom = availability.requireRoom(req.toRoomId());
        if (!toRoom.isActive()) throw new ApiException(ErrorCode.ROOM_INACTIVE);
        if (Objects.equals(ScheduleRoomService.id(schedule.getRoom()), toRoom.getRoomId())) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Phòng đề xuất trùng phòng hiện tại");
        }
        availability.requireFreeForSchedule(toRoom.getRoomId(), schedule.getSemester(), schedule.getDay(),
                schedule.getPeriod(), schedule.getScheduleId());

        RoomChangeRequest r = requestRepository.save(RoomChangeRequest.builder()
                .schedule(schedule).fromRoom(schedule.getRoom()).toRoom(toRoom).requestedBy(teacher)
                .reason(ScheduleRoomService.truncate(req.reason().trim(), 500))
                .status(RoomChangeRequest.Status.PENDING).build());
        String label = RoomAvailabilityService.scheduleLabel(schedule);
        auditService.log(AuditLog.ROOM_CHANGE_REQUEST, r.getRequestId(), "CREATE",
                label + ": " + ScheduleRoomService.roomName(schedule.getRoom()) + " → " + toRoom.getName() + " (" + req.reason().trim() + ")");
        for (User admin : userRepository.findActiveByRole(Roles.ADMIN)) {
            notificationService.create(admin, "Đề xuất đổi phòng mới",
                    AccessService.displayName(teacher.getUser()) + " đề xuất đổi phòng cho " + label, "ROOM", "/admin/room-requests");
        }
        return toResponse(r);
    }

    public List<ChangeRequestResponse> mine(Long teacherUserId) {
        Teacher teacher = accessService.requireTeacher(teacherUserId);
        return requestRepository.findByRequestedBy_IdOrderByCreatedAtDesc(teacher.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional
    public ChangeRequestResponse cancel(Long teacherUserId, Long requestId) {
        RoomChangeRequest r = requireRequest(requestId);
        if (!r.getRequestedBy().getId().equals(teacherUserId)) throw new ApiException(ErrorCode.CHANGE_REQUEST_NOT_FOUND);
        if (r.getStatus() != RoomChangeRequest.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATUS);
        r.setStatus(RoomChangeRequest.Status.CANCELLED);
        requestRepository.save(r);
        auditService.log(AuditLog.ROOM_CHANGE_REQUEST, requestId, "CANCEL", "GV rút đề xuất");
        return toResponse(r);
    }

    public List<ChangeRequestResponse> all(RoomChangeRequest.Status status) {
        return requestRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(r -> status == null || r.getStatus() == status)
                .map(this::toResponse).toList();
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ChangeRequestResponse approve(Long requestId) {
        RoomChangeRequest r = requireRequest(requestId);
        if (r.getStatus() != RoomChangeRequest.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATUS);
        Schedule schedule = r.getSchedule();
        if (isStale(r)) throw new ApiException(ErrorCode.CHANGE_REQUEST_STALE);
        Room toRoom = availability.lockRoom(r.getToRoom().getRoomId());
        scheduleRoomService.validateRoomForSlot(schedule, toRoom);

        Room oldRoom = schedule.getRoom();
        schedule.setRoom(toRoom);
        scheduleRepository.save(schedule);
        r.setStatus(RoomChangeRequest.Status.APPROVED);
        markReviewed(r);
        requestRepository.save(r);
        scheduleRoomService.recordHistory(schedule, oldRoom, toRoom, TimetableRoomHistory.Source.REQUEST, r.getReason());
        auditService.log(AuditLog.ROOM_CHANGE_REQUEST, requestId, "APPROVE", null);
        notificationService.create(r.getRequestedBy().getUser(), "Đề xuất đổi phòng được duyệt",
                RoomAvailabilityService.scheduleLabel(schedule) + " chuyển sang phòng " + toRoom.getName(), "ROOM", "/teacher/rooms");
        scheduleRoomService.notifyRoomChanged(schedule, oldRoom, toRoom, r.getReason());
        return toResponse(r);
    }

    @Transactional
    public ChangeRequestResponse reject(Long requestId, String reason) {
        if (reason == null || reason.isBlank()) throw new ApiException(ErrorCode.REASON_REQUIRED);
        RoomChangeRequest r = requireRequest(requestId);
        if (r.getStatus() != RoomChangeRequest.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATUS);
        r.setStatus(RoomChangeRequest.Status.REJECTED);
        r.setRejectionReason(ScheduleRoomService.truncate(reason.trim(), 500));
        markReviewed(r);
        requestRepository.save(r);
        auditService.log(AuditLog.ROOM_CHANGE_REQUEST, requestId, "REJECT", reason.trim());
        notificationService.create(r.getRequestedBy().getUser(), "Đề xuất đổi phòng bị từ chối",
                RoomAvailabilityService.scheduleLabel(r.getSchedule()) + ". Lý do: " + reason.trim(), "ROOM", "/teacher/rooms");
        return toResponse(r);
    }

    /** Đề xuất lỗi thời: phòng hiện tại của tiết đã khác phòng lúc gửi. */
    static boolean isStale(RoomChangeRequest r) {
        return !Objects.equals(ScheduleRoomService.id(r.getFromRoom()), ScheduleRoomService.id(r.getSchedule().getRoom()));
    }

    private void markReviewed(RoomChangeRequest r) {
        Long actorId = AccessService.currentUserId();
        if (actorId != null) userRepository.findById(actorId).ifPresent(r::setReviewedBy);
        r.setReviewedAt(LocalDateTime.now());
    }

    private RoomChangeRequest requireRequest(Long id) {
        return requestRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.CHANGE_REQUEST_NOT_FOUND));
    }

    ChangeRequestResponse toResponse(RoomChangeRequest r) {
        Schedule s = r.getSchedule();
        Room current = s.getRoom();
        return new ChangeRequestResponse(r.getRequestId(), s.getScheduleId(), RoomAvailabilityService.scheduleLabel(s),
                ScheduleRoomService.id(r.getFromRoom()), r.getFromRoom() == null ? null : r.getFromRoom().getName(),
                ScheduleRoomService.id(current), current == null ? null : current.getName(),
                r.getToRoom().getRoomId(), r.getToRoom().getName(),
                r.getRequestedBy().getId(), AccessService.displayName(r.getRequestedBy().getUser()),
                r.getReason(), r.getStatus(), r.getRejectionReason(),
                AccessService.displayName(r.getReviewedBy()), r.getReviewedAt(), r.getCreatedAt(),
                r.getStatus() == RoomChangeRequest.Status.PENDING && isStale(r));
    }
}
