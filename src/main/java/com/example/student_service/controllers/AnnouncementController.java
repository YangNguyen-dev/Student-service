package com.example.student_service.controllers;

import com.example.student_service.dtos.announcement.AnnouncementDtos.*;
import com.example.student_service.dtos.common.AuditDto;
import com.example.student_service.entities.Announcement;
import com.example.student_service.services.announcement.AnnouncementService;
import com.example.student_service.services.announcement.AudienceService;
import com.example.student_service.services.announcement.ReminderService;
import com.example.student_service.services.common.AuditService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Soạn/gửi thông báo và lịch nhắc việc (GV + Admin; phạm vi kiểm tra trong AudienceService).
 * /admin/audit-logs: nhật ký thao tác dùng chung (chỉ Admin).
 */
@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AnnouncementController {

    AnnouncementService announcementService;
    ReminderService reminderService;
    AudienceService audienceService;
    AuditService auditService;

    private static Long userId(Authentication auth) {
        return Long.parseLong(auth.getName());
    }

    // ===== Thông báo =====

    @GetMapping("/announcements")
    public List<AnnouncementResponse> list(Authentication auth,
                                           @RequestParam(required = false) String q,
                                           @RequestParam(required = false) String type,
                                           @RequestParam(required = false) Announcement.Status status,
                                           @RequestParam(required = false) Announcement.Priority priority,
                                           @RequestParam(required = false) Long creatorId,
                                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
                                           @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return announcementService.list(userId(auth), q, type, status, priority, creatorId, from, to);
    }

    @PostMapping(value = "/announcements", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AnnouncementResponse create(Authentication auth, @RequestPart("data") AnnouncementForm data,
                                       @RequestPart(value = "file", required = false) MultipartFile file) {
        return announcementService.create(userId(auth), data, file);
    }

    @GetMapping("/announcements/{id}")
    public AnnouncementResponse get(Authentication auth, @PathVariable Long id) {
        return announcementService.get(userId(auth), id);
    }

    @PutMapping(value = "/announcements/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AnnouncementResponse update(Authentication auth, @PathVariable Long id, @RequestPart("data") AnnouncementForm data,
                                       @RequestPart(value = "file", required = false) MultipartFile file) {
        return announcementService.update(userId(auth), id, data, file);
    }

    @PutMapping("/announcements/{id}/send")
    public AnnouncementResponse send(Authentication auth, @PathVariable Long id) {
        return announcementService.sendNow(userId(auth), id);
    }

    @PutMapping("/announcements/{id}/unschedule")
    public AnnouncementResponse unschedule(Authentication auth, @PathVariable Long id) {
        return announcementService.unschedule(userId(auth), id);
    }

    @PutMapping("/announcements/{id}/recall")
    public AnnouncementResponse recall(Authentication auth, @PathVariable Long id, @RequestBody RecallForm form) {
        return announcementService.recall(userId(auth), id, form == null ? null : form.reason());
    }

    @DeleteMapping("/announcements/{id}")
    public void delete(Authentication auth, @PathVariable Long id) {
        announcementService.deleteDraft(userId(auth), id);
    }

    @GetMapping("/announcements/{id}/recipients")
    public List<RecipientRow> recipients(Authentication auth, @PathVariable Long id) {
        return announcementService.recipients(userId(auth), id);
    }

    @GetMapping("/announcements/{id}/history")
    public List<AuditDto> history(Authentication auth, @PathVariable Long id) {
        return announcementService.history(userId(auth), id).stream().map(AuditDto::of).toList();
    }

    @GetMapping("/announcements/{id}/attachment")
    public ResponseEntity<Resource> attachment(Authentication auth, @PathVariable Long id) {
        return announcementService.attachmentForManager(userId(auth), id);
    }

    // ----- Chọn đối tượng nhận -----

    @GetMapping("/announcements/audience/classes")
    public List<AudienceService.ClassOption> classOptions(Authentication auth) {
        return audienceService.classOptions(userId(auth));
    }

    @GetMapping("/announcements/audience/users")
    public List<AudienceService.UserOption> userOptions(Authentication auth, @RequestParam(required = false) String q) {
        return audienceService.userOptions(userId(auth), q);
    }

    @PostMapping("/announcements/audience/preview")
    public AudiencePreview preview(Authentication auth, @RequestBody AnnouncementForm form) {
        return announcementService.preview(userId(auth), form.audienceScope(), form.audienceValues());
    }

    // ===== Nhắc việc =====

    @GetMapping("/reminders")
    public List<ReminderResponse> reminders(Authentication auth) {
        return reminderService.list(userId(auth));
    }

    @PostMapping("/reminders")
    public ReminderResponse createReminder(Authentication auth, @RequestBody ReminderForm form) {
        return reminderService.create(userId(auth), form);
    }

    @GetMapping("/reminders/{id}")
    public ReminderResponse reminder(Authentication auth, @PathVariable Long id) {
        return reminderService.get(userId(auth), id);
    }

    @PutMapping("/reminders/{id}")
    public ReminderResponse updateReminder(Authentication auth, @PathVariable Long id, @RequestBody ReminderForm form) {
        return reminderService.update(userId(auth), id, form);
    }

    @PutMapping("/reminders/{id}/cancel")
    public ReminderResponse cancelReminder(Authentication auth, @PathVariable Long id) {
        return reminderService.cancel(userId(auth), id);
    }

    // ===== Nhật ký thao tác (Admin) =====

    @GetMapping("/admin/audit-logs")
    public List<AuditDto> auditLogs(@RequestParam(required = false) String type,
                                    @RequestParam(defaultValue = "200") int limit) {
        return auditService.recent(type == null || type.isBlank() ? null : type, Math.min(Math.max(limit, 1), 1000))
                .stream().map(AuditDto::of).toList();
    }
}
