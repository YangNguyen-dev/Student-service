package com.example.student_service.dtos.room;

import com.example.student_service.entities.Room;
import com.example.student_service.entities.RoomBooking;
import com.example.student_service.entities.RoomChangeRequest;
import com.example.student_service.entities.TimetableRoomHistory;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

/** DTO của phân hệ phòng học (gom một chỗ cho gọn). */
public final class RoomDtos {

    private RoomDtos() {
    }

    // ===== Danh mục phòng =====

    public record RoomRequest(String name, Room.Type type, Integer capacity, String building, Integer floor,
                              String description) {
    }

    public record RoomResponse(Long roomId, String name, Room.Type type, Integer capacity, String building,
                               Integer floor, String description, Room.Status status, String inactiveReason,
                               String label) {
        public static RoomResponse of(Room r) {
            if (r == null) return null;
            return new RoomResponse(r.getRoomId(), r.getName(), r.getType(), r.getCapacity(), r.getBuilding(),
                    r.getFloor(), r.getDescription(), r.getStatus(), r.getInactiveReason(), r.getLabel());
        }
    }

    public record DeactivateRequest(String reason) {
    }

    /** Một tiết TKB / một lượt mượn phòng bị ảnh hưởng khi ngưng sử dụng phòng. */
    public record ImpactItem(String kind, Long id, String description, String teacherName, String status) {
    }

    public record RoomImpact(Long roomId, String roomName, List<ImpactItem> schedules, List<ImpactItem> bookings) {
    }

    // ===== Tiết học =====

    public record PeriodDto(Integer periodNumber, LocalTime startTime, LocalTime endTime, String session) {
    }

    // ===== Lịch phòng =====

    /** Một ô trong lịch phòng: tiết TKB hoặc lượt mượn phòng. */
    public record CalendarEntry(LocalDate date, String dayOfWeek, Integer periodFrom, Integer periodTo,
                                String kind, Long refId, String title, String teacherName, String status) {
    }

    public record RoomCalendar(RoomResponse room, LocalDate from, LocalDate to, List<CalendarEntry> entries) {
    }

    // ===== Xếp phòng cho tiết TKB =====

    public record AssignRoomRequest(Long roomId, String reason) {
    }

    public record AssignRoomResult(Long scheduleId, Long roomId, String roomName, List<String> warnings) {
    }

    public record RoomHistoryDto(Long historyId, Long scheduleId, String scheduleLabel, String oldRoomName,
                                 String newRoomName, TimetableRoomHistory.Source source, String reason,
                                 String changedByName, LocalDateTime changedAt) {
        public static RoomHistoryDto of(TimetableRoomHistory h) {
            return new RoomHistoryDto(h.getHistoryId(), h.getScheduleId(), h.getScheduleLabel(), h.getOldRoomName(),
                    h.getNewRoomName(), h.getSource(), h.getReason(), h.getChangedByName(), h.getChangedAt());
        }
    }

    // ===== Mượn phòng =====

    public record BookingRequest(Long roomId, LocalDate date, Integer periodFrom, Integer periodTo,
                                 Integer attendees, String purpose) {
    }

    public record ReviewRequest(String reason) {
    }

    public record BookingResponse(Long bookingId, Long roomId, String roomName, Long teacherId, String teacherName,
                                  LocalDate date, Integer periodFrom, Integer periodTo, Integer attendees,
                                  String purpose, RoomBooking.Status status, String rejectionReason,
                                  String reviewedByName, LocalDateTime reviewedAt, LocalDateTime createdAt,
                                  List<String> warnings) {
    }

    // ===== Đề xuất đổi phòng =====

    public record ChangeRequestCreate(Long scheduleId, Long toRoomId, String reason) {
    }

    public record ChangeRequestResponse(Long requestId, Long scheduleId, String scheduleLabel, Long fromRoomId,
                                        String fromRoomName, Long currentRoomId, String currentRoomName,
                                        Long toRoomId, String toRoomName, Long teacherId, String teacherName,
                                        String reason, RoomChangeRequest.Status status, String rejectionReason,
                                        String reviewedByName, LocalDateTime reviewedAt, LocalDateTime createdAt,
                                        boolean stale) {
    }
}
