package com.example.student_service.dtos.announcement;

import com.example.student_service.entities.Announcement;
import com.example.student_service.entities.ReminderEvent;

import java.time.LocalDateTime;
import java.util.List;

/** DTO thông báo soạn thủ công, nhắc việc và phía người nhận. */
public final class AnnouncementDtos {

    private AnnouncementDtos() {
    }

    /** action: DRAFT (lưu nháp) / SEND_NOW (gửi ngay) / SCHEDULE (hẹn giờ, cần scheduledAt). */
    public record AnnouncementForm(String title, String content, String type, Announcement.Priority priority,
                                   String link, Announcement.Scope audienceScope, List<String> audienceValues,
                                   String action, LocalDateTime scheduledAt, LocalDateTime expiresAt,
                                   Boolean removeAttachment) {
    }

    public record RecallForm(String reason) {
    }

    public record AnnouncementResponse(Long announcementId, String title, String content, String type,
                                       Announcement.Priority priority, String link, String attachmentName,
                                       Announcement.Scope audienceScope, List<String> audienceValues,
                                       String audienceLabel, Long createdById, String createdByName,
                                       Announcement.Status status, LocalDateTime scheduledAt, LocalDateTime sentAt,
                                       LocalDateTime expiresAt, LocalDateTime recalledAt, String recallReason,
                                       long recipientCount, long readCount, LocalDateTime createdAt,
                                       LocalDateTime updatedAt, boolean canEdit, boolean canRecall) {
    }

    public record RecipientRow(Long notificationId, Long userId, String name, boolean read, LocalDateTime readAt,
                               boolean archived) {
    }

    public record AudiencePreview(String label, int count) {
    }

    // ===== Nhắc việc =====

    public record ReminderForm(String title, String description, ReminderEvent.Category category,
                               LocalDateTime eventTime, List<Integer> offsets, Announcement.Scope audienceScope,
                               List<String> audienceValues, String link) {
    }

    public record DeliveryDto(Integer version, Integer offsetMinutes, Integer recipientCount, LocalDateTime sentAt) {
    }

    public record ReminderResponse(Long eventId, String title, String description, ReminderEvent.Category category,
                                   LocalDateTime eventTime, List<Integer> offsets, Announcement.Scope audienceScope,
                                   List<String> audienceValues, String audienceLabel, String link,
                                   ReminderEvent.Status status, Integer version, String createdByName,
                                   LocalDateTime createdAt, LocalDateTime updatedAt, List<DeliveryDto> deliveries,
                                   List<LocalDateTime> upcoming, boolean canEdit) {
    }

    // ===== Phía người nhận =====

    /** status: UNREAD / READ / ARCHIVED (trạng thái của người nhận, độc lập với trạng thái bản gốc). */
    public record InboxItem(Long notificationId, String title, String message, String type, String priority,
                            String link, String status, boolean isRead, boolean hasAttachment, Long announcementId,
                            String senderName, LocalDateTime createdAt, LocalDateTime readAt) {
    }

    public record InboxDetail(Long notificationId, String title, String content, String type, String priority,
                              String link, String status, String attachmentName, Long announcementId,
                              String senderName, String audienceLabel, LocalDateTime createdAt,
                              LocalDateTime readAt, LocalDateTime expiresAt) {
    }
}
