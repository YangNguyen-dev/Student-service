package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** Yêu cầu sử dụng phòng ngoài thời khóa biểu của giáo viên. */
@Entity
@Table(name = "room_bookings", indexes = @Index(name = "idx_booking_room_date", columnList = "room_id, booking_date"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RoomBooking {

    public enum Status { PENDING, APPROVED, REJECTED, CANCELLED, COMPLETED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    Long bookingId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false)
    Room room;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "teacher_id", nullable = false)
    Teacher teacher;

    @Column(name = "booking_date", nullable = false)
    LocalDate bookingDate;

    @Column(name = "period_from", nullable = false)
    Integer periodFrom;

    @Column(name = "period_to", nullable = false)
    Integer periodTo;

    @Column(name = "attendees")
    Integer attendees;

    @Column(name = "purpose", nullable = false, length = 500)
    String purpose;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    Status status = Status.PENDING;

    @Column(name = "rejection_reason", length = 500)
    String rejectionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    User reviewedBy;

    @Column(name = "reviewed_at")
    LocalDateTime reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
