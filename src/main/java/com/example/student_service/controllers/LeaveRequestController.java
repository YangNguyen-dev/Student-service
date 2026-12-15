package com.example.student_service.controllers;

import com.example.student_service.dtos.common.AuditDto;
import com.example.student_service.dtos.leave.LeaveDtos.*;
import com.example.student_service.entities.LeaveRequest;
import com.example.student_service.services.leave.LeaveRequestService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

/**
 * Đơn nghỉ phép.
 * /leave-requests/**       : HS, GV gửi/xem đơn của mình; GVCN/Admin duyệt (quyền kiểm tra trong service).
 * /admin/leave-requests/** : Admin xem toàn bộ, lọc, thống kê, xuất báo cáo.
 * Gửi/sửa đơn dùng multipart: phần "data" là JSON LeaveForm, phần "file" (tùy chọn) là ảnh/PDF ≤ 5MB.
 */
@RestController
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class LeaveRequestController {

    LeaveRequestService leaveService;

    private static Long userId(Authentication auth) {
        return Long.parseLong(auth.getName());
    }

    @PostMapping(value = "/leave-requests", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public LeaveResponse create(Authentication auth, @RequestPart("data") LeaveForm data,
                                @RequestPart(value = "file", required = false) MultipartFile file) {
        return leaveService.create(userId(auth), data, file);
    }

    @GetMapping("/leave-requests/mine")
    public List<LeaveResponse> mine(Authentication auth) {
        return leaveService.mine(userId(auth));
    }

    @GetMapping("/leave-requests/review")
    public List<LeaveResponse> reviewQueue(Authentication auth, @RequestParam(required = false) LeaveRequest.Status status) {
        return leaveService.reviewQueue(userId(auth), status);
    }

    @GetMapping("/leave-requests/{id}")
    public LeaveResponse get(Authentication auth, @PathVariable Long id) {
        return leaveService.get(userId(auth), id);
    }

    @PutMapping(value = "/leave-requests/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public LeaveResponse update(Authentication auth, @PathVariable Long id, @RequestPart("data") LeaveForm data,
                                @RequestPart(value = "file", required = false) MultipartFile file) {
        return leaveService.update(userId(auth), id, data, file);
    }

    @PutMapping("/leave-requests/{id}/cancel")
    public LeaveResponse cancel(Authentication auth, @PathVariable Long id) {
        return leaveService.cancel(userId(auth), id);
    }

    @PutMapping("/leave-requests/{id}/review")
    public LeaveResponse review(Authentication auth, @PathVariable Long id, @RequestBody ReviewForm form) {
        return leaveService.review(userId(auth), id, form);
    }

    @GetMapping("/leave-requests/{id}/attachment")
    public ResponseEntity<Resource> attachment(Authentication auth, @PathVariable Long id) {
        return leaveService.attachment(userId(auth), id);
    }

    @GetMapping("/leave-requests/{id}/history")
    public List<AuditDto> history(Authentication auth, @PathVariable Long id) {
        return leaveService.history(userId(auth), id).stream().map(AuditDto::of).toList();
    }

    // ===== Admin =====

    @GetMapping("/admin/leave-requests")
    public List<LeaveResponse> adminList(Authentication auth,
                                         @RequestParam(required = false) LeaveRequest.RequesterRole role,
                                         @RequestParam(required = false) LeaveRequest.Status status,
                                         @RequestParam(required = false) LeaveRequest.Type type,
                                         @RequestParam(required = false) Long classId,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                         @RequestParam(required = false) String q) {
        return leaveService.adminSearch(userId(auth), role, status, type, classId, from, to, q);
    }

    @GetMapping("/admin/leave-requests/stats")
    public LeaveStats stats(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return leaveService.stats(from, to);
    }

    @GetMapping("/admin/leave-requests/export")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) LeaveRequest.RequesterRole role,
                                         @RequestParam(required = false) LeaveRequest.Status status,
                                         @RequestParam(required = false) LeaveRequest.Type type,
                                         @RequestParam(required = false) Long classId,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                         @RequestParam(required = false) String q) {
        byte[] body = leaveService.exportCsv(role, status, type, classId, from, to, q);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bao-cao-don-nghi.csv\"")
                .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .body(body);
    }
}
