package com.example.student_service.controllers;

import com.example.student_service.dtos.room.RoomDtos.*;
import com.example.student_service.entities.Room;
import com.example.student_service.entities.RoomBooking;
import com.example.student_service.entities.RoomChangeRequest;
import com.example.student_service.enums.Day;
import com.example.student_service.services.room.*;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/**
 * API phòng học.
 * /rooms/**          : GV + Admin xem danh sách phòng, lịch phòng, phòng trống, khung giờ tiết.
 * /teacher/room-*    : GV mượn phòng, đề xuất đổi phòng cho tiết mình dạy.
 * /admin/rooms|room-*: Admin quản lý danh mục, duyệt yêu cầu, xếp phòng cho TKB.
 */
@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RoomController {

    RoomService roomService;
    RoomAvailabilityService availability;
    ScheduleRoomService scheduleRoomService;
    RoomBookingService bookingService;
    RoomChangeRequestService changeRequestService;

    private static Long userId(Authentication auth) {
        return Long.parseLong(auth.getName());
    }

    // ===== GV + Admin =====

    @GetMapping("/rooms")
    public List<RoomResponse> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return roomService.list(activeOnly);
    }

    @GetMapping("/rooms/periods")
    public List<PeriodDto> periods() {
        return roomService.periods();
    }

    @GetMapping("/rooms/{roomId}/calendar")
    public RoomCalendar calendar(@PathVariable Long roomId,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return availability.calendar(roomId, from, to);
    }

    @GetMapping("/rooms/available")
    public List<RoomResponse> available(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                        @RequestParam Integer periodFrom, @RequestParam Integer periodTo,
                                        @RequestParam(required = false) Room.Type type,
                                        @RequestParam(required = false) Integer minCapacity) {
        return availability.availableForBooking(date, periodFrom, periodTo, type, minCapacity);
    }

    @GetMapping("/rooms/available-for-slot")
    public List<RoomResponse> availableForSlot(@RequestParam Long semesterId, @RequestParam Day day,
                                               @RequestParam Integer period,
                                               @RequestParam(required = false) Long scheduleId) {
        return availability.availableForSlot(semesterId, day, period, scheduleId);
    }

    // ===== Giáo viên =====

    @PostMapping("/teacher/room-bookings")
    public BookingResponse book(Authentication auth, @RequestBody BookingRequest req) {
        return bookingService.create(userId(auth), req);
    }

    @GetMapping("/teacher/room-bookings")
    public List<BookingResponse> myBookings(Authentication auth) {
        return bookingService.mine(userId(auth));
    }

    @PutMapping("/teacher/room-bookings/{id}/cancel")
    public BookingResponse cancelBooking(Authentication auth, @PathVariable Long id) {
        return bookingService.cancel(userId(auth), id);
    }

    @PostMapping("/teacher/room-change-requests")
    public ChangeRequestResponse proposeChange(Authentication auth, @RequestBody ChangeRequestCreate req) {
        return changeRequestService.create(userId(auth), req);
    }

    @GetMapping("/teacher/room-change-requests")
    public List<ChangeRequestResponse> myChangeRequests(Authentication auth) {
        return changeRequestService.mine(userId(auth));
    }

    @PutMapping("/teacher/room-change-requests/{id}/cancel")
    public ChangeRequestResponse cancelChange(Authentication auth, @PathVariable Long id) {
        return changeRequestService.cancel(userId(auth), id);
    }

    // ===== Admin: danh mục phòng =====

    @GetMapping("/admin/rooms/{roomId}")
    public RoomResponse get(@PathVariable Long roomId) {
        return roomService.get(roomId);
    }

    @PostMapping("/admin/rooms")
    public RoomResponse create(@RequestBody RoomRequest req) {
        return roomService.create(req);
    }

    @PutMapping("/admin/rooms/{roomId}")
    public RoomResponse update(@PathVariable Long roomId, @RequestBody RoomRequest req) {
        return roomService.update(roomId, req);
    }

    @DeleteMapping("/admin/rooms/{roomId}")
    public void delete(@PathVariable Long roomId) {
        roomService.delete(roomId);
    }

    @GetMapping("/admin/rooms/{roomId}/impact")
    public RoomImpact impact(@PathVariable Long roomId) {
        return roomService.impact(roomId);
    }

    @PutMapping("/admin/rooms/{roomId}/deactivate")
    public RoomImpact deactivate(@PathVariable Long roomId, @RequestBody DeactivateRequest req) {
        return roomService.deactivate(roomId, req == null ? null : req.reason());
    }

    @PutMapping("/admin/rooms/{roomId}/activate")
    public RoomResponse activate(@PathVariable Long roomId) {
        return roomService.activate(roomId);
    }

    @PutMapping("/admin/school-periods")
    public List<PeriodDto> updatePeriods(@RequestBody List<PeriodDto> items) {
        return roomService.updatePeriods(items);
    }

    // ===== Admin: xếp phòng TKB =====

    @PutMapping("/admin/schedules/{scheduleId}/room")
    public AssignRoomResult assignRoom(@PathVariable Long scheduleId, @RequestBody AssignRoomRequest req) {
        return scheduleRoomService.assign(scheduleId, req.roomId(), req.reason());
    }

    @GetMapping("/admin/schedules/{scheduleId}/room-history")
    public List<RoomHistoryDto> roomHistory(@PathVariable Long scheduleId) {
        return scheduleRoomService.history(scheduleId);
    }

    // ===== Admin: duyệt mượn phòng / đổi phòng =====

    @GetMapping("/admin/room-bookings")
    public List<BookingResponse> bookings(@RequestParam(required = false) RoomBooking.Status status) {
        return bookingService.all(status);
    }

    @PutMapping("/admin/room-bookings/{id}/approve")
    public BookingResponse approveBooking(@PathVariable Long id) {
        return bookingService.approve(id);
    }

    @PutMapping("/admin/room-bookings/{id}/reject")
    public BookingResponse rejectBooking(@PathVariable Long id, @RequestBody ReviewRequest req) {
        return bookingService.reject(id, req == null ? null : req.reason());
    }

    @GetMapping("/admin/room-change-requests")
    public List<ChangeRequestResponse> changeRequests(@RequestParam(required = false) RoomChangeRequest.Status status) {
        return changeRequestService.all(status);
    }

    @PutMapping("/admin/room-change-requests/{id}/approve")
    public ChangeRequestResponse approveChange(@PathVariable Long id) {
        return changeRequestService.approve(id);
    }

    @PutMapping("/admin/room-change-requests/{id}/reject")
    public ChangeRequestResponse rejectChange(@PathVariable Long id, @RequestBody ReviewRequest req) {
        return changeRequestService.reject(id, req == null ? null : req.reason());
    }
}
