package com.example.student_service.controllers;

import com.example.student_service.api.ApiResponse;
import com.example.student_service.dtos.announcement.AnnouncementDtos.InboxDetail;
import com.example.student_service.dtos.announcement.AnnouncementDtos.InboxItem;
import com.example.student_service.services.notification.NotificationService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Hộp thư thông báo của người dùng đang đăng nhập (mọi vai trò). Chỉ trong ứng dụng, không SMS/Zalo/email. */
@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationController {

    NotificationService notificationService;

    private Long getUserId(Authentication authentication) {
        return Long.parseLong(authentication.getName());
    }

    /** status: UNREAD / READ / ARCHIVED / ALL (mặc định: chưa lưu trữ); type: loại; q: tìm kiếm. */
    @GetMapping
    public List<InboxItem> list(Authentication authentication,
                                @RequestParam(required = false) String status,
                                @RequestParam(required = false) String type,
                                @RequestParam(required = false) String q) {
        return notificationService.inbox(getUserId(authentication), status, type, q);
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> unreadCount(Authentication authentication) {
        long count = notificationService.unreadCountForUser(getUserId(authentication));
        return ApiResponse.<Map<String, Long>>builder().data(Map.of("count", count)).build();
    }

    @GetMapping("/{id}")
    public InboxDetail detail(Authentication authentication, @PathVariable Long id) {
        return notificationService.detail(getUserId(authentication), id);
    }

    @GetMapping("/{id}/attachment")
    public ResponseEntity<Resource> attachment(Authentication authentication, @PathVariable Long id) {
        return notificationService.attachment(getUserId(authentication), id);
    }

    @PutMapping("/{id}/read")
    public ApiResponse<String> markRead(Authentication authentication, @PathVariable Long id) {
        notificationService.markOneRead(getUserId(authentication), id);
        return ApiResponse.<String>builder().data("OK").build();
    }

    @PutMapping("/{id}/archive")
    public ApiResponse<String> archive(Authentication authentication, @PathVariable Long id) {
        notificationService.setArchived(getUserId(authentication), id, true);
        return ApiResponse.<String>builder().data("OK").build();
    }

    @PutMapping("/{id}/unarchive")
    public ApiResponse<String> unarchive(Authentication authentication, @PathVariable Long id) {
        notificationService.setArchived(getUserId(authentication), id, false);
        return ApiResponse.<String>builder().data("OK").build();
    }

    @PutMapping("/read-all")
    public ApiResponse<String> markAllRead(Authentication authentication) {
        notificationService.markAllRead(getUserId(authentication));
        return ApiResponse.<String>builder().data("OK").build();
    }
}
