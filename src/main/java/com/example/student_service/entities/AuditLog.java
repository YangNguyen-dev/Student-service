package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/**
 * Nhật ký thao tác dùng chung cho phòng học, đơn nghỉ, hồ sơ (kỷ luật), thông báo.
 * Không có khóa ngoại tới bảng nghiệp vụ để lịch sử vẫn còn khi bản ghi gốc bị xóa.
 */
@Entity
@Table(name = "audit_logs", indexes = @Index(name = "idx_audit_entity", columnList = "entity_type, entity_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AuditLog {

    /** Loại đối tượng được ghi nhật ký. */
    public static final String ROOM = "ROOM";
    public static final String ROOM_BOOKING = "ROOM_BOOKING";
    public static final String ROOM_CHANGE_REQUEST = "ROOM_CHANGE_REQUEST";
    public static final String SCHEDULE_ROOM = "SCHEDULE_ROOM";
    public static final String LEAVE_REQUEST = "LEAVE_REQUEST";
    public static final String STUDENT_PROFILE = "STUDENT_PROFILE";
    public static final String STUDENT_REWARD = "STUDENT_REWARD";
    public static final String STUDENT_DISCIPLINE = "STUDENT_DISCIPLINE";
    public static final String ANNOUNCEMENT = "ANNOUNCEMENT";
    public static final String REMINDER = "REMINDER";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "audit_id")
    Long auditId;

    @Column(name = "entity_type", nullable = false, length = 50)
    String entityType;

    @Column(name = "entity_id", nullable = false)
    Long entityId;

    /** CREATE / UPDATE / DELETE / APPROVE / REJECT / SEND / RECALL ... */
    @Column(name = "action", nullable = false, length = 50)
    String action;

    @Column(name = "actor_id")
    Long actorId;

    @Column(name = "actor_name", length = 255)
    String actorName;

    @Column(name = "detail", columnDefinition = "TEXT")
    String detail;

    @Column(name = "created_at", nullable = false, updatable = false)
    LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
