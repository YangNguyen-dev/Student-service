package com.example.student_service.controllers;

import com.example.student_service.api.ApiResponse;
import com.example.student_service.dtos.response.NotificationResponse;
import com.example.student_service.entities.Notification;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class NotificationController {

    NotificationServiceImp notificationService;

    private Long getUserId(Authentication authentication) {
        return Long.parseLong(authentication.getName());
    }

    @GetMapping
    public List<NotificationResponse> list(Authentication authentication) {
        return notificationService.listForUser(getUserId(authentication)).stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> unreadCount(Authentication authentication) {
        long count = notificationService.unreadCountForUser(getUserId(authentication));
        return ApiResponse.<Map<String, Long>>builder().data(Map.of("count", count)).build();
    }

    @PutMapping("/{id}/read")
    public ApiResponse<String> markRead(Authentication authentication, @PathVariable Long id) {
        notificationService.markOneRead(getUserId(authentication), id);
        return ApiResponse.<String>builder().data("OK").build();
    }

    @PutMapping("/read-all")
    public ApiResponse<String> markAllRead(Authentication authentication) {
        notificationService.markAllRead(getUserId(authentication));
        return ApiResponse.<String>builder().data("OK").build();
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .notificationId(n.getNotificationId())
                .title(n.getTitle())
                .message(n.getMessage())
                .type(n.getType())
                .link(n.getLink())
                .isRead(n.getIsRead())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
