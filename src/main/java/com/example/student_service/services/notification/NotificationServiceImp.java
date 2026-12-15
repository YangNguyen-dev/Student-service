package com.example.student_service.services.notification;

import com.example.student_service.entities.Notification;
import com.example.student_service.entities.User;

import java.util.List;

public interface NotificationServiceImp {

    /** Tạo thông báo mới cho một user (gọi từ các service khác). */
    Notification create(User user, String title, String message, String type, String link);

    List<Notification> listForUser(Long userId);

    long unreadCountForUser(Long userId);

    void markAllRead(Long userId);

    void markOneRead(Long userId, Long notificationId);
}
