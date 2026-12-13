package com.example.student_service.repositories;

import com.example.student_service.entities.Notification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUser_UserIdOrderByCreatedAtDesc(Long userId);

    long countByUser_UserIdAndIsReadFalse(Long userId);

    /**
     * Thông báo người nhận còn nhìn thấy: không thuộc thông báo gốc đã thu hồi / hết hạn / chưa gửi.
     * archived = null → mọi trạng thái lưu trữ.
     */
    @EntityGraph(attributePaths = {"announcement"})
    @Query("SELECT n FROM Notification n LEFT JOIN n.announcement a WHERE n.user.userId = :userId " +
           "AND (a IS NULL OR (a.status = 'SENT' AND (a.expiresAt IS NULL OR a.expiresAt > :now))) " +
           "AND (:archived IS NULL OR n.isArchived = :archived) ORDER BY n.createdAt DESC")
    List<Notification> findVisible(@Param("userId") Long userId, @Param("archived") Boolean archived,
                                   @Param("now") LocalDateTime now);

    @Query("SELECT COUNT(n) FROM Notification n LEFT JOIN n.announcement a WHERE n.user.userId = :userId " +
           "AND n.isRead = false AND (n.isArchived IS NULL OR n.isArchived = false) " +
           "AND (a IS NULL OR (a.status = 'SENT' AND (a.expiresAt IS NULL OR a.expiresAt > :now)))")
    long countVisibleUnread(@Param("userId") Long userId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true, n.readAt = :now WHERE n.user.userId = :userId AND n.isRead = false")
    int markAllReadForUser(@Param("userId") Long userId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("DELETE FROM Notification n WHERE n.user.userId = :userId")
    int deleteAllForUser(@Param("userId") Long userId);

    @EntityGraph(attributePaths = {"user"})
    List<Notification> findByAnnouncement_AnnouncementIdOrderByUser_FullNameAsc(Long announcementId);

    long countByAnnouncement_AnnouncementId(Long announcementId);

    long countByAnnouncement_AnnouncementIdAndIsReadTrue(Long announcementId);
}
