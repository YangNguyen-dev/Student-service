package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Đơn nghỉ phép. HS gửi → GVCN duyệt; GV gửi → Admin duyệt.
 * Một đơn có thể gồm nhiều khoảng ngày không liên tiếp (LeaveRequestRange).
 * Duyệt đơn KHÔNG tự sửa điểm danh của HS và KHÔNG tự phân công dạy thay cho GV.
 */
@Entity
@Table(name = "leave_requests", indexes = {
        @Index(name = "idx_leave_requester", columnList = "requester_id"),
        @Index(name = "idx_leave_class", columnList = "class_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class LeaveRequest {

    public enum RequesterRole { STUDENT, TEACHER }

    public enum Type { SICK, FAMILY, PERSONAL, OTHER }

    public enum Status { PENDING, APPROVED, REJECTED, NEED_ADDITIONAL_INFO, CANCELLED, COMPLETED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "leave_id")
    Long leaveId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requester_id", nullable = false)
    User requester;

    @Enumerated(EnumType.STRING)
    @Column(name = "requester_role", nullable = false, length = 20)
    RequesterRole requesterRole;

    /** Lớp của HS tại thời điểm gửi đơn (để GVCN lớp đó duyệt). null với đơn của GV. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "class_id")
    Classroom classroom;

    @Enumerated(EnumType.STRING)
    @Column(name = "leave_type", nullable = false, length = 20)
    Type leaveType;

    @Column(name = "reason", nullable = false, length = 1000)
    String reason;

    @Column(name = "contact_phone", length = 20)
    String contactPhone;

    @Column(name = "attachment_name", length = 100)
    String attachmentName;

    @Column(name = "attachment_original_name", length = 255)
    String attachmentOriginalName;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    @Builder.Default
    Status status = Status.PENDING;

    /** Ghi chú của người duyệt: lý do từ chối / thông tin cần bổ sung / ghi chú khi duyệt. */
    @Column(name = "reviewer_note", length = 1000)
    String reviewerNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    User reviewedBy;

    @Column(name = "reviewed_at")
    LocalDateTime reviewedAt;

    /** Đơn gửi bổ sung (ngày nghỉ bắt đầu trước ngày gửi). */
    @Column(name = "retroactive", nullable = false, columnDefinition = "boolean not null default false")
    @Builder.Default
    Boolean retroactive = false;

    /** Ngày đầu / ngày cuối của tất cả các khoảng (để lọc, sắp xếp, tự hoàn tất). */
    @Column(name = "start_date", nullable = false)
    LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    LocalDate endDate;

    /** Tổng số ngày nghỉ (buổi = 0.5 ngày). */
    @Column(name = "total_days")
    Double totalDays;

    @OneToMany(mappedBy = "leaveRequest", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("fromDate ASC")
    @Builder.Default
    List<LeaveRequestRange> ranges = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    LocalDateTime createdAt;

    @Column(name = "updated_at")
    LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public boolean isEditable() {
        return status == Status.PENDING || status == Status.NEED_ADDITIONAL_INFO;
    }
}
