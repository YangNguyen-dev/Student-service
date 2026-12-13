package com.example.student_service.services.notification;

import com.example.student_service.entities.Notification;
import com.example.student_service.entities.User;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock NotificationRepository notificationRepository;

    @InjectMocks NotificationService notificationService;

    @Test
    void createStoresUnreadNotification() {
        User user = User.builder().userId(1L).build();
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        Notification n = notificationService.create(user, "Tiêu đề", "Nội dung", "INFO", "/link");

        assertFalse(n.getIsRead());
        assertSame(user, n.getUser());
        assertEquals("Tiêu đề", n.getTitle());
        assertEquals("INFO", n.getType());
    }

    @Test
    void markOneReadRejectsNotificationOfAnotherUser() {
        Notification n = Notification.builder().notificationId(5L)
                .user(User.builder().userId(2L).build()).isRead(false).build();
        when(notificationRepository.findById(5L)).thenReturn(Optional.of(n));

        ApiException ex = assertThrows(ApiException.class, () -> notificationService.markOneRead(1L, 5L));

        assertEquals(ErrorCode.NOTIFICATION_NOT_FOUND, ex.getErrorCode());
        assertFalse(n.getIsRead());
        verify(notificationRepository, never()).save(any());
    }

    @Test
    void markOneReadMarksOwnUnreadNotification() {
        Notification n = Notification.builder().notificationId(5L)
                .user(User.builder().userId(1L).build()).isRead(false).build();
        when(notificationRepository.findById(5L)).thenReturn(Optional.of(n));

        notificationService.markOneRead(1L, 5L);

        assertTrue(n.getIsRead());
        verify(notificationRepository).save(n);
    }

    @Test
    void markOneReadSkipsSaveWhenAlreadyRead() {
        Notification n = Notification.builder().notificationId(5L)
                .user(User.builder().userId(1L).build()).isRead(true).build();
        when(notificationRepository.findById(5L)).thenReturn(Optional.of(n));

        notificationService.markOneRead(1L, 5L);

        verify(notificationRepository, never()).save(any());
    }

    @Test
    void markOneReadRejectsUnknownNotification() {
        when(notificationRepository.findById(5L)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> notificationService.markOneRead(1L, 5L));

        assertEquals(ErrorCode.NOTIFICATION_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void unreadCountDelegatesToRepository() {
        // Chỉ đếm thông báo còn hiển thị (không lưu trữ, không thuộc thông báo gốc đã thu hồi/hết hạn)
        when(notificationRepository.countVisibleUnread(eq(1L), any(java.time.LocalDateTime.class))).thenReturn(3L);

        assertEquals(3L, notificationService.unreadCountForUser(1L));
    }
}
