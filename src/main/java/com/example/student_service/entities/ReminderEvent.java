package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/**
 * Sự kiện cần nhắc (lịch thi, họp phụ huynh, hạn nộp, hoạt động, hạn nhập điểm, cập nhật hồ sơ).
 * Mỗi mốc nhắc (offsetMinutes trước giờ sự kiện) chỉ gửi một lần cho mỗi phiên bản (ReminderDelivery).
 * Sửa sự kiện → tăng version: các mốc của phiên bản cũ không gửi nữa; mốc mới có giờ nhắc đã qua tại thời điểm sửa bị bỏ qua.
 */
@Entity
@Table(name = "reminder_events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReminderEvent {

    public enum Category { EXAM, PARENT_MEETING, DEADLINE, ACTIVITY, GRADE_ENTRY, PROFILE_UPDATE }

    public enum Status { ACTIVE, CANCELLED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "event_id")
    Long eventId;

    @Column(name = "title", nullable = false, length = 255)
    String title;

    @Column(name = "description", length = 1000)
    String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 30)
    Category category;

    @Column(name = "event_time", nullable = false)
    LocalDateTime eventTime;

    /** Các mốc nhắc, số phút trước sự kiện, phân tách dấu phẩy. VD "10080,1440,60" = trước 7 ngày, 1 ngày, 1 giờ. */
    @Column(name = "offsets", nullable = false, length = 200)
    String offsets;

    @Enumerated(EnumType.STRING)
    @Column(name = "audience_scope", nullable = false, length = 20)
    Announcement.Scope audienceScope;

    @Column(name = "audience_value", columnDefinition = "TEXT")
    String audienceValue;

    @Column(name = "audience_label", length = 500)
    String audienceLabel;

    @Column(name = "link", length = 500)
    String link;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    Status status = Status.ACTIVE;

    @Column(name = "version", nullable = false)
    @Builder.Default
    Integer version = 1;

    /** Thời điểm lưu phiên bản hiện tại. */
    @Column(name = "version_saved_at", nullable = false)
    LocalDateTime versionSavedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    User createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    LocalDateTime createdAt;

    @Column(name = "updated_at")
    LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (versionSavedAt == null) versionSavedAt = createdAt;
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
