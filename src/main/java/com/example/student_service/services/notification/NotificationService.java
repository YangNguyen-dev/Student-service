package com.example.student_service.services.notification;

import com.example.student_service.dtos.announcement.AnnouncementDtos.InboxDetail;
import com.example.student_service.dtos.announcement.AnnouncementDtos.InboxItem;
import com.example.student_service.entities.Announcement;
import com.example.student_service.entities.Notification;
import com.example.student_service.entities.User;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.NotificationRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.FileStorageService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

/**
 * Thông báo phía người nhận. Trạng thái người nhận (chưa đọc / đã đọc / lưu trữ) độc lập với trạng thái bản gốc;
 * thông báo gốc đã thu hồi, hết hạn hiển thị không còn hiện với người nhận nhưng lịch sử vẫn giữ.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class NotificationService implements NotificationServiceImp {

    public static final String ANNOUNCEMENT_FOLDER = "announcement";

    NotificationRepository notificationRepository;
    FileStorageService fileStorage;

    @Override
    @Transactional
    public Notification create(User user, String title, String message, String type, String link) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .link(link)
                .isRead(false)
                .build();
        return notificationRepository.save(notification);
    }

    /** Thông báo đang hiển thị (không lưu trữ, không bị thu hồi/hết hạn). */
    @Override
    public List<Notification> listForUser(Long userId) {
        return notificationRepository.findVisible(userId, false, LocalDateTime.now());
    }

    @Override
    public long unreadCountForUser(Long userId) {
        return notificationRepository.countVisibleUnread(userId, LocalDateTime.now());
    }

    @Override
    @Transactional
    public void markAllRead(Long userId) {
        notificationRepository.markAllReadForUser(userId, LocalDateTime.now());
    }

    @Override
    @Transactional
    public void markOneRead(Long userId, Long notificationId) {
        Notification n = requireOwn(userId, notificationId);
        if (!Boolean.TRUE.equals(n.getIsRead())) {
            n.setIsRead(true);
            n.setReadAt(LocalDateTime.now());
            notificationRepository.save(n);
        }
    }

    // ===== Hộp thư người nhận =====

    /** status: UNREAD / READ / ARCHIVED / null (= chưa lưu trữ). type, q: lọc theo loại và tìm theo tiêu đề/nội dung. */
    public List<InboxItem> inbox(Long userId, String status, String type, String q) {
        String st = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        Boolean archived = "ARCHIVED".equals(st) ? Boolean.TRUE : ("ALL".equals(st) ? null : Boolean.FALSE);
        String needle = q == null || q.isBlank() ? null : q.trim().toLowerCase(Locale.ROOT);
        return notificationRepository.findVisible(userId, archived, LocalDateTime.now()).stream()
                .filter(n -> !"UNREAD".equals(st) || !Boolean.TRUE.equals(n.getIsRead()))
                .filter(n -> !"READ".equals(st) || Boolean.TRUE.equals(n.getIsRead()))
                .filter(n -> type == null || type.isBlank() || type.equalsIgnoreCase(n.getType()))
                .filter(n -> needle == null || contains(n.getTitle(), needle) || contains(n.getMessage(), needle))
                .map(NotificationService::toItem)
                .toList();
    }

    /** Chi tiết (đánh dấu đã đọc). Thông báo gốc đã thu hồi/hết hạn → không tìm thấy. */
    @Transactional
    public InboxDetail detail(Long userId, Long notificationId) {
        Notification n = requireVisible(userId, notificationId);
        if (!Boolean.TRUE.equals(n.getIsRead())) {
            n.setIsRead(true);
            n.setReadAt(LocalDateTime.now());
            notificationRepository.save(n);
        }
        Announcement a = n.getAnnouncement();
        return new InboxDetail(n.getNotificationId(), n.getTitle(), a != null ? a.getContent() : n.getMessage(), n.getType(),
                n.getPriority(), n.getLink(), statusOf(n), a == null ? null : a.getAttachmentOriginalName(),
                a == null ? null : a.getAnnouncementId(), a == null ? "Hệ thống" : senderName(a),
                a == null ? null : a.getAudienceLabel(), n.getCreatedAt(), n.getReadAt(), a == null ? null : a.getExpiresAt());
    }

    @Transactional
    public void setArchived(Long userId, Long notificationId, boolean archived) {
        Notification n = requireOwn(userId, notificationId);
        n.setIsArchived(archived);
        if (archived && !Boolean.TRUE.equals(n.getIsRead())) {
            n.setIsRead(true);
            n.setReadAt(LocalDateTime.now());
        }
        notificationRepository.save(n);
    }

    public ResponseEntity<Resource> attachment(Long userId, Long notificationId) {
        Notification n = requireVisible(userId, notificationId);
        Announcement a = n.getAnnouncement();
        if (a == null || a.getAttachmentName() == null) throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        return fileStorage.download(ANNOUNCEMENT_FOLDER, a.getAttachmentName(), a.getAttachmentOriginalName());
    }

    // ===== helpers =====

    private Notification requireOwn(Long userId, Long notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOTIFICATION_NOT_FOUND));
        if (!n.getUser().getUserId().equals(userId)) {
            throw new ApiException(ErrorCode.NOTIFICATION_NOT_FOUND);
        }
        return n;
    }

    private Notification requireVisible(Long userId, Long notificationId) {
        Notification n = requireOwn(userId, notificationId);
        Announcement a = n.getAnnouncement();
        if (a != null && (a.getStatus() != Announcement.Status.SENT
                || (a.getExpiresAt() != null && !a.getExpiresAt().isAfter(LocalDateTime.now())))) {
            throw new ApiException(ErrorCode.NOTIFICATION_NOT_FOUND, "Thông báo đã được thu hồi hoặc hết hạn hiển thị");
        }
        return n;
    }

    static String statusOf(Notification n) {
        if (Boolean.TRUE.equals(n.getIsArchived())) return "ARCHIVED";
        return Boolean.TRUE.equals(n.getIsRead()) ? "READ" : "UNREAD";
    }

    static String senderName(Announcement a) {
        if (a.getReminderEventId() != null) return "Nhắc việc tự động";
        return a.getCreatedBy() == null ? "Nhà trường" : AccessService.displayName(a.getCreatedBy());
    }

    static InboxItem toItem(Notification n) {
        Announcement a = n.getAnnouncement();
        return new InboxItem(n.getNotificationId(), n.getTitle(), n.getMessage(), n.getType(), n.getPriority(), n.getLink(),
                statusOf(n), Boolean.TRUE.equals(n.getIsRead()), a != null && a.getAttachmentName() != null, a == null ? null : a.getAnnouncementId(),
                a == null ? "Hệ thống" : senderName(a), n.getCreatedAt(), n.getReadAt());
    }

    private static boolean contains(String s, String needle) {
        return s != null && s.toLowerCase(Locale.ROOT).contains(needle);
    }
}
