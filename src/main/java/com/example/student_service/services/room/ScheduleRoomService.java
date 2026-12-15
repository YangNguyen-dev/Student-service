package com.example.student_service.services.room;

import com.example.student_service.dtos.room.RoomDtos.AssignRoomResult;
import com.example.student_service.dtos.room.RoomDtos.RoomHistoryDto;
import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.ScheduleRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.TimetableRoomHistoryRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Xếp phòng / đổi phòng cho tiết TKB.
 * Chặn: phòng ngưng sử dụng, phòng trùng tiết khác hoặc lượt mượn đã duyệt, tiết Chào cờ.
 * Chỉ cảnh báo: sai loại phòng môn học yêu cầu, sĩ số lớp vượt sức chứa.
 * Mọi thay đổi ghi vào timetable_room_history.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class ScheduleRoomService {

    public static final String CEREMONY = "CEREMONY";

    ScheduleRepository scheduleRepository;
    StudentRepository studentRepository;
    TimetableRoomHistoryRepository historyRepository;
    RoomAvailabilityService availability;
    AccessService accessService;
    AuditService auditService;
    NotificationServiceImp notificationService;

    /** Cảnh báo (không chặn) cho phòng của tiết: sai loại phòng, vượt sức chứa, phòng ngưng sử dụng. */
    public List<String> warnings(Schedule s) {
        List<String> warnings = new ArrayList<>();
        Room room = s.getRoom();
        if (room == null) return warnings;
        if (!room.isActive()) warnings.add("Phòng " + room.getName() + " đã ngưng sử dụng, cần xếp phòng khác");
        Subject subject = s.getSubject();
        if (subject != null && subject.getRequiredRoomType() != null && subject.getRequiredRoomType() != room.getType()) {
            warnings.add("Môn " + subject.getSubjectname() + " cần phòng loại " + typeLabel(subject.getRequiredRoomType())
                    + ", phòng " + room.getName() + " là " + typeLabel(room.getType()));
        }
        if (room.getCapacity() != null && s.getClassroom() != null) {
            long size = studentRepository.countByClassroom_ClassId(s.getClassroom().getClassId());
            if (size > room.getCapacity()) {
                warnings.add("Sĩ số lớp " + s.getClassroom().getClassroomName() + " (" + size
                        + ") vượt sức chứa phòng " + room.getName() + " (" + room.getCapacity() + ")");
            }
        }
        return warnings;
    }

    /**
     * Kiểm tra và gán phòng cho tiết (dùng khi tạo/sửa tiết ở AdminService, tiết chưa chắc đã có id).
     * Không ghi lịch sử; người gọi gọi {@link #recordHistory} sau khi lưu tiết.
     */
    public void validateRoomForSlot(Schedule schedule, Room room) {
        validateRoomForSlot(schedule, room, true);
    }

    /** requireActive=false khi tiết giữ nguyên phòng cũ (phòng có thể đã ngưng, chỉ cảnh báo). */
    public void validateRoomForSlot(Schedule schedule, Room room, boolean requireActive) {
        if (room == null) return;
        if (CEREMONY.equals(schedule.getScheduleType())) throw new ApiException(ErrorCode.ROOM_NOT_REQUIRED);
        if (requireActive && !room.isActive()) throw new ApiException(ErrorCode.ROOM_INACTIVE);
        availability.lockRoom(room.getRoomId());
        availability.requireFreeForSchedule(room.getRoomId(), schedule.getSemester(), schedule.getDay(),
                schedule.getPeriod(), schedule.getScheduleId());
    }

    /** Admin xếp / đổi / bỏ phòng của một tiết. Đổi phòng đã có cần lý do. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AssignRoomResult assign(Long scheduleId, Long roomId, String reason) {
        Schedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new ApiException(ErrorCode.SCHEDULE_NOT_FOUND));
        Room oldRoom = schedule.getRoom();
        Room newRoom = roomId == null ? null : availability.requireRoom(roomId);
        if (Objects.equals(id(oldRoom), id(newRoom))) {
            return new AssignRoomResult(scheduleId, id(newRoom), newRoom == null ? null : newRoom.getName(), warnings(schedule));
        }
        if (oldRoom != null && (reason == null || reason.isBlank())) throw new ApiException(ErrorCode.REASON_REQUIRED);
        validateRoomForSlot(schedule, newRoom);

        schedule.setRoom(newRoom);
        scheduleRepository.save(schedule);
        TimetableRoomHistory.Source source = oldRoom == null || newRoom == null
                ? TimetableRoomHistory.Source.ASSIGN : TimetableRoomHistory.Source.DIRECT_CHANGE;
        recordHistory(schedule, oldRoom, newRoom, source, reason);
        notifyRoomChanged(schedule, oldRoom, newRoom, reason);
        return new AssignRoomResult(scheduleId, id(newRoom), newRoom == null ? null : newRoom.getName(), warnings(schedule));
    }

    /** Ghi một dòng lịch sử phòng cho tiết + nhật ký thao tác. */
    @Transactional
    public void recordHistory(Schedule schedule, Room oldRoom, Room newRoom, TimetableRoomHistory.Source source, String reason) {
        if (Objects.equals(id(oldRoom), id(newRoom))) return;
        Long actorId = AccessService.currentUserId();
        String actorName = null;
        if (actorId != null) {
            try {
                actorName = AccessService.displayName(accessService.requireUser(actorId));
            } catch (ApiException ignored) {
                // người dùng đã bị xóa: để trống tên
            }
        }
        String label = RoomAvailabilityService.scheduleLabel(schedule);
        historyRepository.save(TimetableRoomHistory.builder()
                .scheduleId(schedule.getScheduleId())
                .scheduleLabel(truncate(label, 255))
                .oldRoomId(id(oldRoom)).oldRoomName(oldRoom == null ? null : oldRoom.getName())
                .newRoomId(id(newRoom)).newRoomName(newRoom == null ? null : newRoom.getName())
                .source(source)
                .reason(reason == null || reason.isBlank() ? null : truncate(reason.trim(), 500))
                .changedBy(actorId)
                .changedByName(actorName)
                .build());
        auditService.log(AuditLog.SCHEDULE_ROOM, schedule.getScheduleId(), source.name(),
                label + ": " + roomName(oldRoom) + " → " + roomName(newRoom) + (reason == null || reason.isBlank() ? "" : " (" + reason.trim() + ")"));
    }

    public List<RoomHistoryDto> history(Long scheduleId) {
        return historyRepository.findByScheduleIdOrderByChangedAtDesc(scheduleId).stream().map(RoomHistoryDto::of).toList();
    }

    /** Báo GV dạy tiết và học sinh lớp khi phòng của tiết (học kỳ hiện tại) thay đổi. */
    public void notifyRoomChanged(Schedule schedule, Room oldRoom, Room newRoom, String reason) {
        if (schedule.getSemester() == null || !Boolean.TRUE.equals(schedule.getSemester().getIsCurrent())) return;
        String title = oldRoom == null ? "Tiết học được xếp phòng" : "Tiết học đổi phòng";
        String msg = RoomAvailabilityService.scheduleLabel(schedule) + ": " + roomName(oldRoom) + " → " + roomName(newRoom)
                + (reason == null || reason.isBlank() ? "" : ". Lý do: " + reason.trim());
        if (schedule.getTeacher() != null) {
            notificationService.create(schedule.getTeacher().getUser(), title, truncate(msg, 1000), "SCHEDULE", "/teacher/schedule");
        }
        if (schedule.getClassroom() != null) {
            for (Student st : studentRepository.findByClassroom_ClassId(schedule.getClassroom().getClassId())) {
                notificationService.create(st.getUser(), title, truncate(msg, 1000), "SCHEDULE", "/student/schedule");
            }
        }
    }

    // ===== helpers =====

    static Long id(Room r) {
        return r == null ? null : r.getRoomId();
    }

    static String roomName(Room r) {
        return r == null ? "Chưa xếp phòng" : r.getName();
    }

    public static String typeLabel(Room.Type t) {
        if (t == null) return "";
        return switch (t) {
            case NORMAL -> "Phòng thường";
            case LABORATORY -> "Phòng thí nghiệm";
            case COMPUTER -> "Phòng máy tính";
        };
    }

    static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }
}
