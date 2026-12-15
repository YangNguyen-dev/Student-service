package com.example.student_service.services.announcement;

import com.example.student_service.dtos.announcement.AnnouncementDtos.*;
import com.example.student_service.entities.Announcement;
import com.example.student_service.entities.AuditLog;
import com.example.student_service.entities.Notification;
import com.example.student_service.entities.User;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.AnnouncementRepository;
import com.example.student_service.repositories.NotificationRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.common.FileStorageService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Thông báo soạn thủ công: nháp → hẹn giờ/gửi ngay → thu hồi; hết hạn hiển thị tự chuyển EXPIRED.
 * - Chỉ sửa được khi DRAFT/SCHEDULED (người tạo hoặc Admin). Nội dung đã gửi không sửa được.
 * - Thu hồi chỉ ẩn với người nhận, không xóa lịch sử gửi/đọc.
 * - Mọi thao tác (tạo, sửa, hẹn giờ, gửi, thu hồi, xóa nháp) ghi nhật ký.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class AnnouncementService {

    public static final String FOLDER = "announcement";
    static final int MESSAGE_PREVIEW = 300;

    AnnouncementRepository announcementRepository;
    NotificationRepository notificationRepository;
    AudienceService audienceService;
    AccessService accessService;
    AuditService auditService;
    FileStorageService fileStorage;

    // ===== Quản lý =====

    @Transactional
    public AnnouncementResponse create(Long userId, AnnouncementForm form, MultipartFile file) {
        User creator = accessService.requireUser(userId);
        Announcement a = Announcement.builder().createdBy(creator).status(Announcement.Status.DRAFT).build();
        apply(userId, a, form);
        if (file != null && !file.isEmpty()) {
            FileStorageService.StoredFile stored = fileStorage.store(file, FOLDER);
            a.setAttachmentName(stored.storedName());
            a.setAttachmentOriginalName(stored.originalName());
        }
        a = announcementRepository.save(a);
        auditService.log(AuditLog.ANNOUNCEMENT, a.getAnnouncementId(), "CREATE", a.getTitle() + " → " + a.getAudienceLabel());
        handleAction(a, form.action());
        return toResponse(a, userId);
    }

    @Transactional
    public AnnouncementResponse update(Long userId, Long id, AnnouncementForm form, MultipartFile file) {
        Announcement a = requireManageable(userId, id);
        if (!a.isEditable()) throw new ApiException(ErrorCode.INVALID_STATUS, "Thông báo đã gửi không thể sửa nội dung");
        apply(userId, a, form);
        if (file != null && !file.isEmpty()) {
            FileStorageService.StoredFile stored = fileStorage.store(file, FOLDER);
            fileStorage.delete(FOLDER, a.getAttachmentName());
            a.setAttachmentName(stored.storedName());
            a.setAttachmentOriginalName(stored.originalName());
        } else if (Boolean.TRUE.equals(form.removeAttachment()) && a.getAttachmentName() != null) {
            fileStorage.delete(FOLDER, a.getAttachmentName());
            a.setAttachmentName(null);
            a.setAttachmentOriginalName(null);
        }
        a.setStatus(Announcement.Status.DRAFT); // handleAction đặt lại SCHEDULED / SENT theo hành động
        a = announcementRepository.save(a);
        auditService.log(AuditLog.ANNOUNCEMENT, id, "UPDATE", a.getTitle() + " → " + a.getAudienceLabel());
        handleAction(a, form.action());
        return toResponse(a, userId);
    }

    @Transactional
    public AnnouncementResponse sendNow(Long userId, Long id) {
        Announcement a = requireManageable(userId, id);
        if (!a.isEditable()) throw new ApiException(ErrorCode.INVALID_STATUS);
        deliver(a);
        return toResponse(a, userId);
    }

    /** Hủy hẹn giờ → quay về nháp. */
    @Transactional
    public AnnouncementResponse unschedule(Long userId, Long id) {
        Announcement a = requireManageable(userId, id);
        if (a.getStatus() != Announcement.Status.SCHEDULED) throw new ApiException(ErrorCode.INVALID_STATUS);
        a.setStatus(Announcement.Status.DRAFT);
        a.setScheduledAt(null);
        announcementRepository.save(a);
        auditService.log(AuditLog.ANNOUNCEMENT, id, "UNSCHEDULE", null);
        return toResponse(a, userId);
    }

    @Transactional
    public AnnouncementResponse recall(Long userId, Long id, String reason) {
        Announcement a = requireManageable(userId, id);
        if (a.getStatus() != Announcement.Status.SENT && a.getStatus() != Announcement.Status.EXPIRED) {
            throw new ApiException(ErrorCode.INVALID_STATUS, "Chỉ thu hồi được thông báo đã gửi");
        }
        if (reason == null || reason.isBlank()) throw new ApiException(ErrorCode.REASON_REQUIRED);
        a.setStatus(Announcement.Status.RECALLED);
        a.setRecalledAt(LocalDateTime.now());
        a.setRecallReason(truncate(reason.trim(), 500));
        announcementRepository.save(a);
        auditService.log(AuditLog.ANNOUNCEMENT, id, "RECALL", reason.trim());
        return toResponse(a, userId);
    }

    @Transactional
    public void deleteDraft(Long userId, Long id) {
        Announcement a = requireManageable(userId, id);
        if (!a.isEditable()) throw new ApiException(ErrorCode.INVALID_STATUS, "Chỉ xóa được thông báo chưa gửi");
        auditService.log(AuditLog.ANNOUNCEMENT, id, "DELETE", a.getTitle());
        fileStorage.delete(FOLDER, a.getAttachmentName());
        announcementRepository.delete(a);
    }

    public List<AnnouncementResponse> list(Long userId, String q, String type, Announcement.Status status,
                                           Announcement.Priority priority, Long creatorId,
                                           LocalDateTime from, LocalDateTime to) {
        boolean admin = audienceService.requireSender(userId);
        List<Announcement> all = admin ? announcementRepository.findByReminderEventIdIsNullOrderByCreatedAtDesc()
                : announcementRepository.findByCreatedBy_UserIdAndReminderEventIdIsNullOrderByCreatedAtDesc(userId);
        String needle = q == null || q.isBlank() ? null : q.trim().toLowerCase(Locale.ROOT);
        return all.stream()
                .filter(a -> needle == null || a.getTitle().toLowerCase(Locale.ROOT).contains(needle))
                .filter(a -> type == null || type.isBlank() || type.equals(a.getType()))
                .filter(a -> status == null || a.getStatus() == status)
                .filter(a -> priority == null || a.getPriority() == priority)
                .filter(a -> creatorId == null || (a.getCreatedBy() != null && creatorId.equals(a.getCreatedBy().getUserId())))
                .filter(a -> from == null || !a.getCreatedAt().isBefore(from))
                .filter(a -> to == null || !a.getCreatedAt().isAfter(to))
                .map(a -> toResponse(a, userId)).toList();
    }

    public AnnouncementResponse get(Long userId, Long id) {
        return toResponse(requireManageable(userId, id), userId);
    }

    public List<RecipientRow> recipients(Long userId, Long id) {
        requireManageable(userId, id);
        return notificationRepository.findByAnnouncement_AnnouncementIdOrderByUser_FullNameAsc(id).stream()
                .map(n -> new RecipientRow(n.getNotificationId(), n.getUser().getUserId(), AccessService.displayName(n.getUser()),
                        Boolean.TRUE.equals(n.getIsRead()), n.getReadAt(), Boolean.TRUE.equals(n.getIsArchived())))
                .toList();
    }

    public List<AuditLog> history(Long userId, Long id) {
        requireManageable(userId, id);
        return auditService.history(AuditLog.ANNOUNCEMENT, id);
    }

    public AudiencePreview preview(Long userId, Announcement.Scope scope, List<String> values) {
        AudienceService.Audience aud = audienceService.validate(userId, scope, values);
        return new AudiencePreview(aud.label(), audienceService.resolve(aud.scope(), aud.value()).size());
    }

    public ResponseEntity<Resource> attachmentForManager(Long userId, Long id) {
        Announcement a = requireManageable(userId, id);
        return fileStorage.download(FOLDER, a.getAttachmentName(), a.getAttachmentOriginalName());
    }

    // ===== Gửi =====

    /** Tạo bản ghi người nhận cho thông báo; trả về số người nhận. */
    @Transactional
    public int deliver(Announcement a) {
        List<User> recipients = audienceService.resolve(a.getAudienceScope(), a.getAudienceValue());
        String preview = preview(a.getContent());
        for (User u : recipients) {
            notificationRepository.save(Notification.builder()
                    .user(u).title(a.getTitle()).message(preview).type(a.getType())
                    .link(a.getLink()).priority(a.getPriority().name()).announcement(a)
                    .isRead(false).isArchived(false).build());
        }
        a.setStatus(Announcement.Status.SENT);
        a.setSentAt(LocalDateTime.now());
        a.setRecipientCount(recipients.size());
        announcementRepository.save(a);
        auditService.log(AuditLog.ANNOUNCEMENT, a.getAnnouncementId(), "SEND", "Gửi tới " + recipients.size() + " người");
        return recipients.size();
    }

    /** Scheduler: gửi các thông báo hẹn giờ đã đến hạn; chuyển EXPIRED các thông báo hết hạn hiển thị. */
    @Transactional
    public int processDue() {
        LocalDateTime now = LocalDateTime.now();
        int sent = 0;
        for (Announcement a : announcementRepository.findByStatusAndScheduledAtLessThanEqual(Announcement.Status.SCHEDULED, now)) {
            if (a.getExpiresAt() != null && !a.getExpiresAt().isAfter(now)) {
                a.setStatus(Announcement.Status.EXPIRED);
                announcementRepository.save(a);
                auditService.log(AuditLog.ANNOUNCEMENT, a.getAnnouncementId(), "EXPIRE", "Hết hạn trước giờ gửi, không gửi");
                continue;
            }
            deliver(a);
            sent++;
        }
        announcementRepository.expireDue(now);
        return sent;
    }

    // ===== helpers =====

    private void handleAction(Announcement a, String action) {
        String act = action == null ? "DRAFT" : action.trim().toUpperCase(Locale.ROOT);
        switch (act) {
            case "DRAFT" -> {
            }
            case "SEND_NOW" -> deliver(a);
            case "SCHEDULE" -> {
                if (a.getScheduledAt() == null || !a.getScheduledAt().isAfter(LocalDateTime.now())) {
                    throw new ApiException(ErrorCode.SCHEDULE_TIME_INVALID);
                }
                a.setStatus(Announcement.Status.SCHEDULED);
                announcementRepository.save(a);
                auditService.log(AuditLog.ANNOUNCEMENT, a.getAnnouncementId(), "SCHEDULE", "Hẹn gửi lúc " + a.getScheduledAt());
            }
            default -> throw new ApiException(ErrorCode.INVALID_REQUEST, "Hành động không hợp lệ");
        }
    }

    void apply(Long userId, Announcement a, AnnouncementForm form) {
        if (form == null) throw new ApiException(ErrorCode.INVALID_REQUEST);
        if (form.title() == null || form.title().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập tiêu đề");
        if (form.content() == null || form.content().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập nội dung");
        if (form.content().length() > 20000) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nội dung quá dài");
        AudienceService.Audience aud = audienceService.validate(userId, form.audienceScope(), form.audienceValues());
        String link = form.link() == null || form.link().isBlank() ? null : form.link().trim();
        if (link != null && (!link.startsWith("/") || link.startsWith("//"))) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Đường dẫn liên quan phải là màn hình trong hệ thống (bắt đầu bằng /)");
        }
        LocalDateTime scheduled = "SCHEDULE".equalsIgnoreCase(form.action()) ? form.scheduledAt() : null;
        LocalDateTime base = scheduled != null ? scheduled : LocalDateTime.now();
        if (form.expiresAt() != null && !form.expiresAt().isAfter(base)) {
            throw new ApiException(ErrorCode.SCHEDULE_TIME_INVALID, "Thời hạn hiển thị phải sau thời điểm gửi");
        }
        a.setTitle(truncate(form.title().trim(), 255));
        a.setContent(form.content().trim());
        a.setType(form.type() == null || form.type().isBlank() ? "GENERAL" : truncate(form.type().trim().toUpperCase(Locale.ROOT), 50));
        a.setPriority(form.priority() == null ? Announcement.Priority.NORMAL : form.priority());
        a.setLink(link);
        a.setAudienceScope(aud.scope());
        a.setAudienceValue(aud.value());
        a.setAudienceLabel(truncate(aud.label(), 500));
        a.setScheduledAt(scheduled);
        a.setExpiresAt(form.expiresAt());
    }

    /** Người tạo hoặc Admin. */
    private Announcement requireManageable(Long userId, Long id) {
        boolean admin = audienceService.requireSender(userId);
        Announcement a = announcementRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.ANNOUNCEMENT_NOT_FOUND));
        boolean own = a.getCreatedBy() != null && a.getCreatedBy().getUserId().equals(userId);
        if (!admin && !own) throw new ApiException(ErrorCode.ANNOUNCEMENT_NOT_FOUND);
        return a;
    }

    AnnouncementResponse toResponse(Announcement a, Long viewerId) {
        long total = a.getAnnouncementId() == null ? 0 : notificationRepository.countByAnnouncement_AnnouncementId(a.getAnnouncementId());
        long read = a.getAnnouncementId() == null ? 0 : notificationRepository.countByAnnouncement_AnnouncementIdAndIsReadTrue(a.getAnnouncementId());
        List<String> values = a.getAudienceValue() == null || a.getAudienceValue().isBlank() ? List.of()
                : Arrays.asList(a.getAudienceValue().split(","));
        return new AnnouncementResponse(a.getAnnouncementId(), a.getTitle(), a.getContent(), a.getType(), a.getPriority(),
                a.getLink(), a.getAttachmentOriginalName(), a.getAudienceScope(), values, a.getAudienceLabel(),
                a.getCreatedBy() == null ? null : a.getCreatedBy().getUserId(), AccessService.displayName(a.getCreatedBy()),
                a.getStatus(), a.getScheduledAt(), a.getSentAt(), a.getExpiresAt(), a.getRecalledAt(), a.getRecallReason(),
                total, read, a.getCreatedAt(), a.getUpdatedAt(), a.isEditable(),
                a.getStatus() == Announcement.Status.SENT || a.getStatus() == Announcement.Status.EXPIRED);
    }

    static String preview(String content) {
        if (content == null) return null;
        String flat = content.replaceAll("\\s+", " ").trim();
        return flat.length() <= MESSAGE_PREVIEW ? flat : flat.substring(0, MESSAGE_PREVIEW) + "…";
    }

    static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }
}
