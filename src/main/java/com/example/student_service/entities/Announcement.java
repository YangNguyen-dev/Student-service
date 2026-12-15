package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/**
 * Thông báo gốc soạn thủ công (hoặc sinh từ lịch nhắc việc).
 * Trạng thái bản gốc (DRAFT/SCHEDULED/SENT/RECALLED/EXPIRED) tách riêng với trạng thái của từng người nhận
 * (chưa đọc/đã đọc/lưu trữ) nằm ở bảng notifications.
 */
@Entity
@Table(name = "announcements", indexes = @Index(name = "idx_announcement_status", columnList = "status"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Announcement {

    public enum Priority { NORMAL, IMPORTANT, URGENT }

    public enum Status { DRAFT, SCHEDULED, SENT, RECALLED, EXPIRED }

    /** ALL: toàn trường; ROLE: theo vai trò; GRADE: theo khối; CLASS: theo lớp; USER: từng cá nhân. */
    public enum Scope { ALL, ROLE, GRADE, CLASS, USER }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "announcement_id")
    Long announcementId;

    @Column(name = "title", nullable = false, length = 255)
    String title;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    String content;

    /** GENERAL / ACADEMIC / EXAM / EVENT / PARENT_MEETING / DEADLINE / REMINDER / OTHER */
    @Column(name = "type", nullable = false, length = 50)
    String type;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = false, length = 20)
    @Builder.Default
    Priority priority = Priority.NORMAL;

    /** Màn hình liên quan để người nhận chuyển tới (tùy chọn, đường dẫn nội bộ). */
    @Column(name = "link", length = 500)
    String link;

    @Column(name = "attachment_name", length = 100)
    String attachmentName;

    @Column(name = "attachment_original_name", length = 255)
    String attachmentOriginalName;

    @Enumerated(EnumType.STRING)
    @Column(name = "audience_scope", nullable = false, length = 20)
    Scope audienceScope;

    /** Danh sách giá trị phân tách dấu phẩy: vai trò, khối, id lớp hoặc id người dùng. */
    @Column(name = "audience_value", columnDefinition = "TEXT")
    String audienceValue;

    /** Mô tả dễ đọc của đối tượng nhận, VD "Lớp 10A1, 10A2". */
    @Column(name = "audience_label", length = 500)
    String audienceLabel;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    User createdBy;

    /** Sinh từ lịch nhắc việc (null = soạn thủ công). */
    @Column(name = "reminder_event_id")
    Long reminderEventId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    Status status = Status.DRAFT;

    @Column(name = "scheduled_at")
    LocalDateTime scheduledAt;

    @Column(name = "sent_at")
    LocalDateTime sentAt;

    /** Hết hạn hiển thị: sau thời điểm này người nhận không còn thấy thông báo. */
    @Column(name = "expires_at")
    LocalDateTime expiresAt;

    @Column(name = "recalled_at")
    LocalDateTime recalledAt;

    @Column(name = "recall_reason", length = 500)
    String recallReason;

    @Column(name = "recipient_count")
    Integer recipientCount;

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
        return status == Status.DRAFT || status == Status.SCHEDULED;
    }
}
