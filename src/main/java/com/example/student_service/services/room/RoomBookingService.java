package com.example.student_service.services.room;

import com.example.student_service.dtos.room.RoomDtos.BookingRequest;
import com.example.student_service.dtos.room.RoomDtos.BookingResponse;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.RoomBookingRepository;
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

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Mượn phòng ngoài TKB: GV gửi (PENDING) → Admin duyệt (APPROVED) / từ chối (REJECTED, bắt buộc lý do);
 * GV hủy (CANCELLED) khi chưa diễn ra; qua ngày sử dụng → COMPLETED (scheduler).
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class RoomBookingService {

    RoomBookingRepository bookingRepository;
    UserRepository userRepository;
    RoomAvailabilityService availability;
    AccessService accessService;
    AuditService auditService;
    NotificationServiceImp notificationService;

    // ===== Giáo viên =====

    @Transactional
    public BookingResponse create(Long teacherUserId, BookingRequest req) {
        Teacher teacher = accessService.requireTeacher(teacherUserId);
        if (req == null || req.date() == null) throw new ApiException(ErrorCode.INVALID_REQUEST, "Chọn ngày mượn phòng");
        if (req.date().isBefore(LocalDate.now())) throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Không thể mượn phòng cho ngày đã qua");
        RoomAvailabilityService.validatePeriodRange(req.periodFrom(), req.periodTo());
        if (req.purpose() == null || req.purpose().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập mục đích sử dụng");
        if (req.attendees() != null && req.attendees() < 1) throw new ApiException(ErrorCode.INVALID_REQUEST, "Số người phải lớn hơn 0");

        Room room = availability.requireRoom(req.roomId());
        if (!room.isActive()) throw new ApiException(ErrorCode.ROOM_INACTIVE);
        availability.requireFreeForBooking(room.getRoomId(), req.date(), req.periodFrom(), req.periodTo(), null);

        RoomBooking booking = bookingRepository.save(RoomBooking.builder()
                .room(room).teacher(teacher).bookingDate(req.date())
                .periodFrom(req.periodFrom()).periodTo(req.periodTo())
                .attendees(req.attendees())
                .purpose(ScheduleRoomService.truncate(req.purpose().trim(), 500))
                .status(RoomBooking.Status.PENDING)
                .build());
        auditService.log(AuditLog.ROOM_BOOKING, booking.getBookingId(), "CREATE", describe(booking));
        for (User admin : userRepository.findActiveByRole(Roles.ADMIN)) {
            notificationService.create(admin, "Yêu cầu mượn phòng mới",
                    AccessService.displayName(teacher.getUser()) + " xin mượn " + describe(booking),
                    "ROOM", "/admin/room-requests");
        }
        return toResponse(booking);
    }

    public List<BookingResponse> mine(Long teacherUserId) {
        Teacher teacher = accessService.requireTeacher(teacherUserId);
        return bookingRepository.findByTeacher_IdOrderByBookingDateDescPeriodFromAsc(teacher.getId()).stream()
                .map(this::toResponse).toList();
    }

    @Transactional
    public BookingResponse cancel(Long teacherUserId, Long bookingId) {
        RoomBooking b = requireBooking(bookingId);
        if (!b.getTeacher().getId().equals(teacherUserId)) throw new ApiException(ErrorCode.BOOKING_NOT_FOUND);
        boolean cancellable = b.getStatus() == RoomBooking.Status.PENDING
                || (b.getStatus() == RoomBooking.Status.APPROVED && !b.getBookingDate().isBefore(LocalDate.now()));
        if (!cancellable) throw new ApiException(ErrorCode.INVALID_STATUS);
        boolean wasApproved = b.getStatus() == RoomBooking.Status.APPROVED;
        b.setStatus(RoomBooking.Status.CANCELLED);
        bookingRepository.save(b);
        auditService.log(AuditLog.ROOM_BOOKING, bookingId, "CANCEL", "GV hủy " + describe(b));
        if (wasApproved) {
            for (User admin : userRepository.findActiveByRole(Roles.ADMIN)) {
                notificationService.create(admin, "Lượt mượn phòng bị hủy",
                        AccessService.displayName(b.getTeacher().getUser()) + " đã hủy " + describe(b), "ROOM", "/admin/room-requests");
            }
        }
        return toResponse(b);
    }

    // ===== Admin =====

    public List<BookingResponse> all(RoomBooking.Status status) {
        List<RoomBooking> list = status == null ? bookingRepository.findAllByOrderByCreatedAtDesc()
                : bookingRepository.findByStatusOrderByBookingDateAscPeriodFromAsc(status);
        return list.stream().map(this::toResponse).toList();
    }

    /** Duyệt: khóa phòng rồi kiểm tra lại TKB + các lượt đã duyệt trong cùng transaction. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse approve(Long bookingId) {
        RoomBooking b = requireBooking(bookingId);
        if (b.getStatus() != RoomBooking.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATUS);
        if (b.getBookingDate().isBefore(LocalDate.now())) throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Ngày mượn đã qua");
        Room room = availability.lockRoom(b.getRoom().getRoomId());
        if (!room.isActive()) throw new ApiException(ErrorCode.ROOM_INACTIVE);
        availability.requireFreeForBooking(room.getRoomId(), b.getBookingDate(), b.getPeriodFrom(), b.getPeriodTo(), b.getBookingId());

        b.setStatus(RoomBooking.Status.APPROVED);
        b.setRejectionReason(null);
        markReviewed(b);
        bookingRepository.save(b);
        auditService.log(AuditLog.ROOM_BOOKING, bookingId, "APPROVE", describe(b));
        notificationService.create(b.getTeacher().getUser(), "Yêu cầu mượn phòng được duyệt",
                "Bạn được dùng " + describe(b), "ROOM", "/teacher/rooms");
        return toResponse(b);
    }

    @Transactional
    public BookingResponse reject(Long bookingId, String reason) {
        if (reason == null || reason.isBlank()) throw new ApiException(ErrorCode.REASON_REQUIRED);
        RoomBooking b = requireBooking(bookingId);
        if (b.getStatus() != RoomBooking.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATUS);
        b.setStatus(RoomBooking.Status.REJECTED);
        b.setRejectionReason(ScheduleRoomService.truncate(reason.trim(), 500));
        markReviewed(b);
        bookingRepository.save(b);
        auditService.log(AuditLog.ROOM_BOOKING, bookingId, "REJECT", reason.trim());
        notificationService.create(b.getTeacher().getUser(), "Yêu cầu mượn phòng bị từ chối",
                describe(b) + ". Lý do: " + reason.trim(), "ROOM", "/teacher/rooms");
        return toResponse(b);
    }

    /** Lượt đã duyệt mà ngày sử dụng đã qua → COMPLETED. */
    @Transactional
    public int completePast() {
        return bookingRepository.completePast(LocalDate.now());
    }

    // ===== helpers =====

    private void markReviewed(RoomBooking b) {
        Long actorId = AccessService.currentUserId();
        if (actorId != null) userRepository.findById(actorId).ifPresent(b::setReviewedBy);
        b.setReviewedAt(LocalDateTime.now());
    }

    private RoomBooking requireBooking(Long id) {
        return bookingRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.BOOKING_NOT_FOUND));
    }

    static String describe(RoomBooking b) {
        return "phòng " + b.getRoom().getName() + " ngày " + b.getBookingDate().format(RoomAvailabilityService.DMY)
                + " (" + RoomAvailabilityService.periodRange(b.getPeriodFrom(), b.getPeriodTo()) + ")";
    }

    BookingResponse toResponse(RoomBooking b) {
        List<String> warnings = new ArrayList<>();
        Room room = b.getRoom();
        if (b.getAttendees() != null && room.getCapacity() != null && b.getAttendees() > room.getCapacity()) {
            warnings.add("Số người (" + b.getAttendees() + ") vượt sức chứa phòng (" + room.getCapacity() + ")");
        }
        if (b.getStatus() == RoomBooking.Status.PENDING) {
            if (!room.isActive()) warnings.add("Phòng đang ngưng sử dụng");
            warnings.addAll(availability.conflictsForBooking(room.getRoomId(), b.getBookingDate(),
                    b.getPeriodFrom(), b.getPeriodTo(), b.getBookingId()));
        }
        return new BookingResponse(b.getBookingId(), room.getRoomId(), room.getName(), b.getTeacher().getId(),
                AccessService.displayName(b.getTeacher().getUser()), b.getBookingDate(), b.getPeriodFrom(), b.getPeriodTo(),
                b.getAttendees(), b.getPurpose(), b.getStatus(), b.getRejectionReason(),
                AccessService.displayName(b.getReviewedBy()), b.getReviewedAt(), b.getCreatedAt(), warnings);
    }
}
