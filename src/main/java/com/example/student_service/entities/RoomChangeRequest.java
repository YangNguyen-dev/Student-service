package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/**
 * Đề xuất đổi phòng cho một tiết trong TKB do giáo viên dạy tiết đó gửi.
 * Khi còn PENDING thời khóa biểu chưa thay đổi; chỉ đổi khi Admin duyệt.
 */
@Entity
@Table(name = "room_change_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RoomChangeRequest {

    public enum Status { PENDING, APPROVED, REJECTED, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    Long requestId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "schedule_id", nullable = false)
    Schedule schedule;

    /** Phòng của tiết tại thời điểm gửi đề xuất (null = chưa xếp phòng). Dùng để phát hiện đề xuất lỗi thời. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "from_room_id")
    Room fromRoom;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "to_room_id", nullable = false)
    Room toRoom;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_by", nullable = false)
    Teacher requestedBy;

    @Column(name = "reason", nullable = false, length = 500)
    String reason;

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
