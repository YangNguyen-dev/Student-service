package com.example.student_service.services.announcement;

import com.example.student_service.dtos.announcement.AnnouncementDtos.*;
import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.AnnouncementRepository;
import com.example.student_service.repositories.ReminderDeliveryRepository;
import com.example.student_service.repositories.ReminderEventRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Lịch nhắc việc tự động (lịch thi, họp phụ huynh, hạn nộp, hoạt động, hạn nhập điểm, cập nhật hồ sơ).
 * Quy tắc gửi (scheduler mỗi phút):
 * - Chỉ sự kiện ACTIVE và chưa diễn ra.
 * - Mỗi mốc (eventTime − offset) gửi đúng một lần cho mỗi phiên bản (khóa duy nhất event+version+offset).
 * - Mốc có giờ nhắc trước thời điểm lưu phiên bản hiện tại bị bỏ qua (không gửi bù khi vừa sửa/tạo).
 * - Sửa thời gian/đối tượng → phiên bản mới, mốc cũ dừng; hủy → dừng hẳn và báo người đã nhận nhắc.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class ReminderService {

    static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");
    static final int MAX_OFFSETS = 6;
    static final int MAX_OFFSET_MINUTES = 60 * 24 * 60; // 60 ngày

    ReminderEventRepository eventRepository;
    ReminderDeliveryRepository deliveryRepository;
    AnnouncementRepository announcementRepository;
    AnnouncementService announcementService;
    AudienceService audienceService;
    AccessService accessService;
    AuditService auditService;

    @Transactional
    public ReminderResponse create(Long userId, ReminderForm form) {
        ReminderEvent e = ReminderEvent.builder().createdBy(accessService.requireUser(userId))
                .status(ReminderEvent.Status.ACTIVE).version(1).versionSavedAt(LocalDateTime.now()).build();
        apply(userId, e, form);
        e = eventRepository.save(e);
        auditService.log(AuditLog.REMINDER, e.getEventId(), "CREATE", describe(e));
        return toResponse(e, userId);
    }

    @Transactional
    public ReminderResponse update(Long userId, Long id, ReminderForm form) {
        ReminderEvent e = requireManageable(userId, id);
        if (e.getStatus() != ReminderEvent.Status.ACTIVE) throw new ApiException(ErrorCode.INVALID_STATUS, "Sự kiện đã hủy");
        if (!e.getEventTime().isAfter(LocalDateTime.now())) throw new ApiException(ErrorCode.INVALID_STATUS, "Sự kiện đã diễn ra");
        String before = describe(e);
        LocalDateTime oldTime = e.getEventTime();
        apply(userId, e, form);
        e.setVersion(e.getVersion() + 1);
        e.setVersionSavedAt(LocalDateTime.now());
        eventRepository.save(e);
        auditService.log(AuditLog.REMINDER, id, "UPDATE", before + " → " + describe(e));
        // Người đã nhận nhắc của phiên bản cũ cần biết sự kiện đổi giờ
        if (!oldTime.equals(e.getEventTime()) && !deliveryRepository.findByEventIdOrderBySentAtDesc(id).isEmpty()) {
            sendNotice(e, "Thay đổi lịch: " + e.getTitle(),
                    "Sự kiện \"" + e.getTitle() + "\" đổi từ " + oldTime.format(FMT) + " sang " + e.getEventTime().format(FMT) + ".");
        }
        return toResponse(e, userId);
    }

    @Transactional
    public ReminderResponse cancel(Long userId, Long id) {
        ReminderEvent e = requireManageable(userId, id);
        if (e.getStatus() == ReminderEvent.Status.CANCELLED) return toResponse(e, userId);
        e.setStatus(ReminderEvent.Status.CANCELLED);
        eventRepository.save(e);
        auditService.log(AuditLog.REMINDER, id, "CANCEL", describe(e));
        if (e.getEventTime().isAfter(LocalDateTime.now()) && !deliveryRepository.findByEventIdOrderBySentAtDesc(id).isEmpty()) {
            sendNotice(e, "Hủy sự kiện: " + e.getTitle(),
                    "Sự kiện \"" + e.getTitle() + "\" lúc " + e.getEventTime().format(FMT) + " đã bị hủy.");
        }
        return toResponse(e, userId);
    }

    public List<ReminderResponse> list(Long userId) {
        boolean admin = audienceService.requireSender(userId);
        List<ReminderEvent> events = admin ? eventRepository.findAllByOrderByEventTimeDesc()
                : eventRepository.findByCreatedBy_UserIdOrderByEventTimeDesc(userId);
        return events.stream().map(e -> toResponse(e, userId)).toList();
    }

    public ReminderResponse get(Long userId, Long id) {
        return toResponse(requireManageable(userId, id), userId);
    }

    /** Scheduler: gửi các mốc nhắc đến hạn. Trả về số lượt nhắc đã gửi. */
    @Transactional
    public int processDue() {
        LocalDateTime now = LocalDateTime.now();
        int sent = 0;
        for (ReminderEvent e : eventRepository.findByStatusAndEventTimeAfter(ReminderEvent.Status.ACTIVE, now)) {
            for (Integer offset : parseOffsets(e.getOffsets())) {
                LocalDateTime fireAt = e.getEventTime().minusMinutes(offset);
                if (fireAt.isAfter(now) || fireAt.isBefore(e.getVersionSavedAt())) continue;
                if (deliveryRepository.existsByEventIdAndVersionAndOffsetMinutes(e.getEventId(), e.getVersion(), offset)) continue;
                Announcement a = buildAnnouncement(e, "Nhắc lịch: " + e.getTitle(), reminderText(e, offset));
                int count = announcementService.deliver(a);
                deliveryRepository.save(ReminderDelivery.builder()
                        .eventId(e.getEventId()).version(e.getVersion()).offsetMinutes(offset)
                        .announcementId(a.getAnnouncementId()).recipientCount(count).sentAt(now).build());
                sent++;
            }
        }
        return sent;
    }

    // ===== helpers =====

    private void sendNotice(ReminderEvent e, String title, String content) {
        Announcement a = buildAnnouncement(e, title, content);
        a.setPriority(Announcement.Priority.IMPORTANT);
        announcementService.deliver(a);
    }

    private Announcement buildAnnouncement(ReminderEvent e, String title, String content) {
        return announcementRepository.save(Announcement.builder()
                .title(AnnouncementService.truncate(title, 255)).content(content).type("REMINDER")
                .priority(e.getCategory() == ReminderEvent.Category.EXAM ? Announcement.Priority.IMPORTANT : Announcement.Priority.NORMAL)
                .link(e.getLink()).audienceScope(e.getAudienceScope()).audienceValue(e.getAudienceValue())
                .audienceLabel(e.getAudienceLabel()).createdBy(e.getCreatedBy()).reminderEventId(e.getEventId())
                .status(Announcement.Status.DRAFT)
                .expiresAt(e.getEventTime().plusDays(1))
                .build());
    }

    static String reminderText(ReminderEvent e, int offset) {
        StringBuilder sb = new StringBuilder();
        sb.append(categoryLabel(e.getCategory())).append(": ").append(e.getTitle())
                .append(" — diễn ra lúc ").append(e.getEventTime().format(FMT))
                .append(" (còn ").append(offsetLabel(offset)).append(").");
        if (e.getDescription() != null && !e.getDescription().isBlank()) sb.append("\n").append(e.getDescription());
        return sb.toString();
    }

    void apply(Long userId, ReminderEvent e, ReminderForm form) {
        if (form == null || form.title() == null || form.title().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập tên sự kiện");
        if (form.category() == null) throw new ApiException(ErrorCode.INVALID_REQUEST, "Chọn loại sự kiện");
        if (form.eventTime() == null || !form.eventTime().isAfter(LocalDateTime.now())) {
            throw new ApiException(ErrorCode.SCHEDULE_TIME_INVALID, "Thời gian sự kiện phải ở tương lai");
        }
        List<Integer> offsets = form.offsets() == null ? List.of() : form.offsets().stream()
                .filter(Objects::nonNull).distinct().sorted(Comparator.reverseOrder()).toList();
        if (offsets.isEmpty()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Chọn ít nhất một mốc nhắc");
        if (offsets.size() > MAX_OFFSETS) throw new ApiException(ErrorCode.INVALID_REQUEST, "Tối đa " + MAX_OFFSETS + " mốc nhắc");
        if (offsets.stream().anyMatch(o -> o < 0 || o > MAX_OFFSET_MINUTES)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Mốc nhắc phải trong khoảng 0 phút – 60 ngày trước sự kiện");
        }
        String link = form.link() == null || form.link().isBlank() ? null : form.link().trim();
        if (link != null && (!link.startsWith("/") || link.startsWith("//"))) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Đường dẫn liên quan phải là màn hình trong hệ thống");
        }
        AudienceService.Audience aud = audienceService.validate(userId, form.audienceScope(), form.audienceValues());
        e.setTitle(AnnouncementService.truncate(form.title().trim(), 255));
        e.setDescription(form.description() == null || form.description().isBlank() ? null
                : AnnouncementService.truncate(form.description().trim(), 1000));
        e.setCategory(form.category());
        e.setEventTime(form.eventTime().withSecond(0).withNano(0));
        e.setOffsets(offsets.stream().map(String::valueOf).collect(Collectors.joining(",")));
        e.setAudienceScope(aud.scope());
        e.setAudienceValue(aud.value());
        e.setAudienceLabel(AnnouncementService.truncate(aud.label(), 500));
        e.setLink(link);
    }

    private ReminderEvent requireManageable(Long userId, Long id) {
        boolean admin = audienceService.requireSender(userId);
        ReminderEvent e = eventRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.REMINDER_NOT_FOUND));
        if (!admin && (e.getCreatedBy() == null || !e.getCreatedBy().getUserId().equals(userId))) {
            throw new ApiException(ErrorCode.REMINDER_NOT_FOUND);
        }
        return e;
    }

    static List<Integer> parseOffsets(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        List<Integer> out = new ArrayList<>();
        for (String s : csv.split(",")) {
            try {
                out.add(Integer.valueOf(s.trim()));
            } catch (NumberFormatException ignored) {
                // bỏ qua giá trị hỏng
            }
        }
        return out;
    }

    static String offsetLabel(int minutes) {
        if (minutes == 0) return "ngay bây giờ";
        if (minutes % 1440 == 0) return (minutes / 1440) + " ngày";
        if (minutes % 60 == 0) return (minutes / 60) + " giờ";
        return minutes + " phút";
    }

    static String categoryLabel(ReminderEvent.Category c) {
        return switch (c) {
            case EXAM -> "Lịch thi";
            case PARENT_MEETING -> "Họp phụ huynh";
            case DEADLINE -> "Hạn nộp";
            case ACTIVITY -> "Hoạt động";
            case GRADE_ENTRY -> "Hạn nhập điểm";
            case PROFILE_UPDATE -> "Cập nhật hồ sơ";
        };
    }

    private static String describe(ReminderEvent e) {
        return e.getTitle() + " @ " + e.getEventTime().format(FMT) + " [" + e.getOffsets() + "] → " + e.getAudienceLabel();
    }

    ReminderResponse toResponse(ReminderEvent e, Long viewerId) {
        List<DeliveryDto> deliveries = e.getEventId() == null ? List.of()
                : deliveryRepository.findByEventIdOrderBySentAtDesc(e.getEventId()).stream()
                .map(d -> new DeliveryDto(d.getVersion(), d.getOffsetMinutes(), d.getRecipientCount(), d.getSentAt())).toList();
        LocalDateTime now = LocalDateTime.now();
        List<LocalDateTime> upcoming = e.getStatus() != ReminderEvent.Status.ACTIVE ? List.of()
                : parseOffsets(e.getOffsets()).stream().map(o -> e.getEventTime().minusMinutes(o))
                .filter(t -> t.isAfter(now) && !t.isBefore(e.getVersionSavedAt())).sorted().toList();
        List<String> values = e.getAudienceValue() == null || e.getAudienceValue().isBlank() ? List.of()
                : Arrays.asList(e.getAudienceValue().split(","));
        return new ReminderResponse(e.getEventId(), e.getTitle(), e.getDescription(), e.getCategory(), e.getEventTime(),
                parseOffsets(e.getOffsets()), e.getAudienceScope(), values, e.getAudienceLabel(), e.getLink(), e.getStatus(),
                e.getVersion(), AccessService.displayName(e.getCreatedBy()), e.getCreatedAt(), e.getUpdatedAt(),
                deliveries, upcoming, e.getStatus() == ReminderEvent.Status.ACTIVE && e.getEventTime().isAfter(now));
    }
}
