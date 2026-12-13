package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/** Phòng học: phòng thường, phòng thí nghiệm, phòng máy tính. Không xóa khi đã có lịch sử, chỉ ngưng sử dụng. */
@Entity
@Table(name = "rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Room {

    public enum Type { NORMAL, LABORATORY, COMPUTER }

    public enum Status { ACTIVE, INACTIVE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "room_id")
    Long roomId;

    @Column(name = "name", nullable = false, unique = true, length = 100)
    String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false, length = 20)
    @Builder.Default
    Type type = Type.NORMAL;

    @Column(name = "capacity")
    Integer capacity;

    @Column(name = "building", length = 100)
    String building;

    @Column(name = "floor")
    Integer floor;

    @Column(name = "description", length = 500)
    String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20,
            columnDefinition = "varchar(20) not null default 'ACTIVE'")
    @Builder.Default
    Status status = Status.ACTIVE;

    /** Lý do ngưng sử dụng (hỏng, bảo trì...). */
    @Column(name = "inactive_reason", length = 500)
    String inactiveReason;

    @Column(name = "created_at", updatable = false)
    LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public boolean isActive() {
        return status == Status.ACTIVE;
    }

    public String getLabel() {
        StringBuilder sb = new StringBuilder(name);
        if (building != null && !building.isBlank()) {
            sb.append(" (").append(building);
            if (floor != null) sb.append(", tầng ").append(floor);
            sb.append(')');
        }
        return sb.toString();
    }
}
