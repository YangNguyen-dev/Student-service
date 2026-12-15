package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/**
 * Thông báo in-app gửi tới một người dùng.
 */
@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    Long notificationId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @Column(name = "title", nullable = false, length = 255)
    String title;

    @Column(name = "message", length = 1000)
    String message;

    /** Loại thông báo: REGISTER_APPROVED / REGISTER_REJECTED / ACCOUNT_BANNED / GRADE_UPDATED / SYSTEM */
    @Column(name = "type", length = 50)
    String type;

    /** Link tùy chọn để điều hướng khi click */
    @Column(name = "link", length = 500)
    String link;

    @Column(name = "is_read", nullable = false)
    @Builder.Default
    Boolean isRead = false;

    /** Thời điểm đọc (null = chưa đọc hoặc dữ liệu cũ). */
    @Column(name = "read_at")
    LocalDateTime readAt;

    /** Người nhận ẩn/lưu trữ thông báo (không xóa lịch sử). */
    @Column(name = "is_archived", nullable = false, columnDefinition = "boolean not null default false")
    @Builder.Default
    Boolean isArchived = false;

    /** NORMAL / IMPORTANT / URGENT */
    @Column(name = "priority", length = 20)
    String priority;

    /** Thông báo soạn thủ công / nhắc việc mà bản ghi này thuộc về (null = thông báo sự kiện hệ thống). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "announcement_id")
    Announcement announcement;

    @Column(name = "created_at", nullable = false, updatable = false)
    LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (isRead == null) isRead = false;
        if (isArchived == null) isArchived = false;
        if (priority == null) priority = "NORMAL";
    }
}
