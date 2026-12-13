package com.example.student_service.repositories;

import com.example.student_service.entities.Announcement;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    @EntityGraph(attributePaths = {"createdBy"})
    List<Announcement> findByReminderEventIdIsNullOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"createdBy"})
    List<Announcement> findByCreatedBy_UserIdAndReminderEventIdIsNullOrderByCreatedAtDesc(Long userId);

    /** Thông báo hẹn giờ đã tới giờ gửi. */
    List<Announcement> findByStatusAndScheduledAtLessThanEqual(Announcement.Status status, LocalDateTime now);

    @Modifying
    @Query("UPDATE Announcement a SET a.status = 'EXPIRED' WHERE a.status = 'SENT' AND a.expiresAt IS NOT NULL AND a.expiresAt <= :now")
    int expireDue(@Param("now") LocalDateTime now);

    @Modifying
    @Query("UPDATE Announcement a SET a.createdBy = null WHERE a.createdBy.userId = :userId")
    int clearCreator(@Param("userId") Long userId);
}
