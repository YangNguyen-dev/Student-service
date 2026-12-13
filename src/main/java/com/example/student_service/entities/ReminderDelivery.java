package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

/** Đánh dấu một mốc nhắc của một phiên bản sự kiện đã gửi — khóa duy nhất chặn gửi trùng. */
@Entity
@Table(name = "reminder_deliveries", uniqueConstraints = @UniqueConstraint(
        name = "uk_reminder_delivery", columnNames = {"event_id", "version", "offset_minutes"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ReminderDelivery {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "delivery_id")
    Long deliveryId;

    @Column(name = "event_id", nullable = false)
    Long eventId;

    @Column(name = "version", nullable = false)
    Integer version;

    @Column(name = "offset_minutes", nullable = false)
    Integer offsetMinutes;

    @Column(name = "announcement_id")
    Long announcementId;

    @Column(name = "recipient_count")
    Integer recipientCount;

    @Column(name = "sent_at", nullable = false)
    LocalDateTime sentAt;
}
