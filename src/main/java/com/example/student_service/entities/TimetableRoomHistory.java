package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/**
 * Lịch sử phân/đổi phòng của từng tiết TKB.
 * Lưu bản chụp tên phòng và mô tả tiết (không khóa ngoại) để lịch sử còn nguyên khi tiết/phòng thay đổi.
 */
@Entity
@Table(name = "timetable_room_history", indexes = @Index(name = "idx_room_history_schedule", columnList = "schedule_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TimetableRoomHistory {

    /** ASSIGN: xếp phòng lần đầu / bỏ phòng; DIRECT_CHANGE: Admin đổi trực tiếp; REQUEST: duyệt đề xuất của GV. */
    public enum Source { ASSIGN, DIRECT_CHANGE, REQUEST }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "history_id")
    Long historyId;

    @Column(name = "schedule_id", nullable = false)
    Long scheduleId;

    @Column(name = "schedule_label", length = 255)
    String scheduleLabel;

    @Column(name = "old_room_id")
    Long oldRoomId;

    @Column(name = "old_room_name", length = 100)
    String oldRoomName;

    @Column(name = "new_room_id")
    Long newRoomId;

    @Column(name = "new_room_name", length = 100)
    String newRoomName;

    @Enumerated(EnumType.STRING)
    @Column(name = "source", nullable = false, length = 20)
    Source source;

    @Column(name = "reason", length = 500)
    String reason;

    @Column(name = "changed_by")
    Long changedBy;

    @Column(name = "changed_by_name", length = 255)
    String changedByName;

    @Column(name = "changed_at", nullable = false)
    LocalDateTime changedAt;

    @PrePersist
    void onCreate() {
        if (changedAt == null) changedAt = LocalDateTime.now();
    }
}
