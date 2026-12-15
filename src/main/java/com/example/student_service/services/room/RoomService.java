package com.example.student_service.services.room;

import com.example.student_service.dtos.room.RoomDtos.*;
import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

/** Danh mục phòng học, ngưng/kích hoạt phòng và danh mục tiết học. */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class RoomService {

    static final List<RoomBooking.Status> ACTIVE_BOOKINGS = List.of(RoomBooking.Status.PENDING, RoomBooking.Status.APPROVED);

    RoomRepository roomRepository;
    ScheduleRepository scheduleRepository;
    RoomBookingRepository bookingRepository;
    RoomChangeRequestRepository changeRequestRepository;
    TimetableRoomHistoryRepository historyRepository;
    SchoolPeriodRepository periodRepository;
    RoomAvailabilityService availability;
    AuditService auditService;
    NotificationServiceImp notificationService;

    public List<RoomResponse> list(boolean activeOnly) {
        List<Room> rooms = activeOnly
                ? roomRepository.findByStatusOrderByNameAsc(Room.Status.ACTIVE)
                : roomRepository.findAllByOrderByNameAsc();
        return rooms.stream().map(RoomResponse::of).toList();
    }

    public RoomResponse get(Long roomId) {
        return RoomResponse.of(availability.requireRoom(roomId));
    }

    @Transactional
    public RoomResponse create(RoomRequest req) {
        String name = normalizeName(req);
        roomRepository.findByNameIgnoreCase(name).ifPresent(r -> { throw new ApiException(ErrorCode.ROOM_EXISTS); });
        Room room = Room.builder()
                .name(name)
                .type(req.type() != null ? req.type() : Room.Type.NORMAL)
                .capacity(validCapacity(req.capacity()))
                .building(trim(req.building()))
                .floor(req.floor())
                .description(trim(req.description()))
                .status(Room.Status.ACTIVE)
                .build();
        room = roomRepository.save(room);
        auditService.log(AuditLog.ROOM, room.getRoomId(), "CREATE", "Tạo phòng " + room.getLabel());
        return RoomResponse.of(room);
    }

    @Transactional
    public RoomResponse update(Long roomId, RoomRequest req) {
        Room room = availability.requireRoom(roomId);
        String name = normalizeName(req);
        roomRepository.findByNameIgnoreCase(name).ifPresent(r -> {
            if (!r.getRoomId().equals(roomId)) throw new ApiException(ErrorCode.ROOM_EXISTS);
        });
        String before = describe(room);
        room.setName(name);
        if (req.type() != null) room.setType(req.type());
        room.setCapacity(validCapacity(req.capacity()));
        room.setBuilding(trim(req.building()));
        room.setFloor(req.floor());
        room.setDescription(trim(req.description()));
        room = roomRepository.save(room);
        auditService.log(AuditLog.ROOM, roomId, "UPDATE", before + " → " + describe(room));
        return RoomResponse.of(room);
    }

    /** Chỉ xóa được phòng chưa từng được dùng; phòng có lịch sử chỉ có thể ngưng sử dụng. */
    @Transactional
    public void delete(Long roomId) {
        Room room = availability.requireRoom(roomId);
        boolean used = scheduleRepository.existsByRoom_RoomId(roomId)
                || bookingRepository.existsByRoom_RoomId(roomId)
                || changeRequestRepository.existsByFromRoom_RoomIdOrToRoom_RoomId(roomId, roomId)
                || historyRepository.existsByOldRoomIdOrNewRoomId(roomId, roomId);
        if (used) throw new ApiException(ErrorCode.ROOM_HAS_HISTORY);
        roomRepository.delete(room);
        auditService.log(AuditLog.ROOM, roomId, "DELETE", "Xóa phòng " + room.getName());
    }

    /** Danh sách tiết TKB (học kỳ hiện tại/sắp tới) và lượt mượn sắp tới sẽ bị ảnh hưởng nếu ngưng phòng. */
    public RoomImpact impact(Long roomId) {
        Room room = availability.requireRoom(roomId);
        List<Long> semesterIds = availability.currentAndFutureSemesters().stream().map(Semester::getId).toList();
        List<ImpactItem> schedules = semesterIds.isEmpty() ? List.of()
                : scheduleRepository.findByRoom_RoomIdAndSemester_IdIn(roomId, semesterIds).stream()
                .sorted(Comparator.comparing((Schedule s) -> s.getDay().ordinal()).thenComparing(Schedule::getPeriod))
                .map(s -> new ImpactItem("SCHEDULE", s.getScheduleId(), RoomAvailabilityService.scheduleLabel(s),
                        RoomAvailabilityService.teacherName(s.getTeacher()), null))
                .toList();
        List<ImpactItem> bookings = bookingRepository
                .findByRoom_RoomIdAndBookingDateGreaterThanEqualAndStatusIn(roomId, LocalDate.now(), ACTIVE_BOOKINGS).stream()
                .sorted(Comparator.comparing(RoomBooking::getBookingDate).thenComparing(RoomBooking::getPeriodFrom))
                .map(b -> new ImpactItem("BOOKING", b.getBookingId(),
                        b.getBookingDate().format(RoomAvailabilityService.DMY) + " · "
                                + RoomAvailabilityService.periodRange(b.getPeriodFrom(), b.getPeriodTo()) + " · " + b.getPurpose(),
                        RoomAvailabilityService.teacherName(b.getTeacher()), b.getStatus().name()))
                .toList();
        return new RoomImpact(roomId, room.getName(), schedules, bookings);
    }

    /**
     * Ngưng sử dụng phòng (hỏng, bảo trì...). Lượt mượn sắp tới bị từ chối/hủy, đề xuất đổi sang phòng này bị từ chối,
     * GV liên quan nhận thông báo. Các tiết TKB vẫn giữ phòng để Admin xếp lại (danh sách trả về trong impact).
     */
    @Transactional
    public RoomImpact deactivate(Long roomId, String reason) {
        if (reason == null || reason.isBlank()) throw new ApiException(ErrorCode.REASON_REQUIRED);
        Room room = availability.lockRoom(roomId);
        RoomImpact impact = impact(roomId);
        if (!room.isActive()) return impact;

        room.setStatus(Room.Status.INACTIVE);
        room.setInactiveReason(reason.trim());
        roomRepository.save(room);

        String why = "Phòng " + room.getName() + " ngưng sử dụng: " + reason.trim();
        Set<Long> notified = new HashSet<>();
        for (RoomBooking b : bookingRepository.findByRoom_RoomIdAndBookingDateGreaterThanEqualAndStatusIn(
                roomId, LocalDate.now(), ACTIVE_BOOKINGS)) {
            b.setStatus(b.getStatus() == RoomBooking.Status.PENDING ? RoomBooking.Status.REJECTED : RoomBooking.Status.CANCELLED);
            b.setRejectionReason(why);
            b.setReviewedAt(LocalDateTime.now());
            bookingRepository.save(b);
            auditService.log(AuditLog.ROOM_BOOKING, b.getBookingId(), b.getStatus().name(), why);
            notificationService.create(b.getTeacher().getUser(), "Lượt mượn phòng bị hủy",
                    "Lượt mượn phòng " + room.getName() + " ngày " + b.getBookingDate().format(RoomAvailabilityService.DMY)
                            + " không thể thực hiện. " + why, "ROOM", "/teacher/rooms");
            notified.add(b.getTeacher().getId());
        }
        for (RoomChangeRequest r : changeRequestRepository.findAllByOrderByCreatedAtDesc()) {
            if (r.getStatus() != RoomChangeRequest.Status.PENDING || !r.getToRoom().getRoomId().equals(roomId)) continue;
            r.setStatus(RoomChangeRequest.Status.REJECTED);
            r.setRejectionReason(why);
            r.setReviewedAt(LocalDateTime.now());
            changeRequestRepository.save(r);
            auditService.log(AuditLog.ROOM_CHANGE_REQUEST, r.getRequestId(), "REJECTED", why);
            notificationService.create(r.getRequestedBy().getUser(), "Đề xuất đổi phòng bị từ chối", why, "ROOM", "/teacher/rooms");
        }
        List<Long> semesterIds = availability.currentAndFutureSemesters().stream().map(Semester::getId).toList();
        if (!semesterIds.isEmpty()) {
            for (Schedule s : scheduleRepository.findByRoom_RoomIdAndSemester_IdIn(roomId, semesterIds)) {
                if (s.getTeacher() == null || !notified.add(s.getTeacher().getId())) continue;
                notificationService.create(s.getTeacher().getUser(), "Phòng học ngưng sử dụng",
                        why + ". Các tiết dạy tại phòng này sẽ được xếp lại phòng.", "ROOM", "/teacher/schedule");
            }
        }
        auditService.log(AuditLog.ROOM, roomId, "DEACTIVATE", reason.trim()
                + " (ảnh hưởng " + impact.schedules().size() + " tiết TKB, " + impact.bookings().size() + " lượt mượn)");
        return impact;
    }

    @Transactional
    public RoomResponse activate(Long roomId) {
        Room room = availability.requireRoom(roomId);
        room.setStatus(Room.Status.ACTIVE);
        room.setInactiveReason(null);
        auditService.log(AuditLog.ROOM, roomId, "ACTIVATE", "Phòng " + room.getName() + " hoạt động trở lại");
        return RoomResponse.of(roomRepository.save(room));
    }

    // ===== Danh mục tiết học =====

    public List<PeriodDto> periods() {
        return periodRepository.findAllByOrderByPeriodNumberAsc().stream()
                .map(p -> new PeriodDto(p.getPeriodNumber(), p.getStartTime(), p.getEndTime(), p.getSession()))
                .toList();
    }

    @Transactional
    public List<PeriodDto> updatePeriods(List<PeriodDto> items) {
        if (items == null || items.isEmpty()) throw new ApiException(ErrorCode.INVALID_REQUEST);
        for (PeriodDto p : items) {
            if (p.periodNumber() == null || p.periodNumber() < SchoolPeriod.FIRST || p.periodNumber() > SchoolPeriod.LAST
                    || p.startTime() == null || p.endTime() == null || !p.startTime().isBefore(p.endTime())) {
                throw new ApiException(ErrorCode.INVALID_REQUEST, "Giờ của tiết " + p.periodNumber() + " không hợp lệ");
            }
            periodRepository.save(SchoolPeriod.builder()
                    .periodNumber(p.periodNumber())
                    .startTime(p.startTime())
                    .endTime(p.endTime())
                    .session(p.session() != null ? p.session() : (p.periodNumber() <= 5 ? "MORNING" : "AFTERNOON"))
                    .build());
        }
        return periods();
    }

    /** Khung giờ mặc định: sáng tiết 1–5 từ 7:00, chiều tiết 6–10 từ 13:00; mỗi tiết 45 phút, nghỉ 5 phút. */
    @Transactional
    public void seedDefaultPeriodsIfEmpty() {
        if (periodRepository.count() > 0) return;
        for (int i = 1; i <= 10; i++) {
            boolean morning = i <= 5;
            int index = morning ? i - 1 : i - 6;
            LocalTime start = LocalTime.of(morning ? 7 : 13, 0).plusMinutes(index * 50L);
            if (index >= 2) start = start.plusMinutes(15); // ra chơi sau tiết 2 / tiết 7
            periodRepository.save(SchoolPeriod.builder()
                    .periodNumber(i).startTime(start).endTime(start.plusMinutes(45))
                    .session(morning ? "MORNING" : "AFTERNOON").build());
        }
    }

    // ===== helpers =====

    private static String normalizeName(RoomRequest req) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Tên phòng không được để trống");
        }
        return req.name().trim();
    }

    private static Integer validCapacity(Integer capacity) {
        if (capacity != null && (capacity < 1 || capacity > 500)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Sức chứa phải từ 1 đến 500");
        }
        return capacity;
    }

    private static String trim(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String describe(Room r) {
        return r.getName() + " [" + r.getType() + ", " + (r.getCapacity() == null ? "?" : r.getCapacity()) + " chỗ]";
    }
}
