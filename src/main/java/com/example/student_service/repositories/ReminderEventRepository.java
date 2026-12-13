package com.example.student_service.repositories;

import com.example.student_service.entities.ReminderEvent;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReminderEventRepository extends JpaRepository<ReminderEvent, Long> {

    @EntityGraph(attributePaths = {"createdBy"})
    List<ReminderEvent> findAllByOrderByEventTimeDesc();

    @EntityGraph(attributePaths = {"createdBy"})
    List<ReminderEvent> findByCreatedBy_UserIdOrderByEventTimeDesc(Long userId);

    /** Sự kiện còn hiệu lực, chưa diễn ra. */
    List<ReminderEvent> findByStatusAndEventTimeAfter(ReminderEvent.Status status, LocalDateTime now);

    @Modifying
    @Query("UPDATE ReminderEvent e SET e.createdBy = null WHERE e.createdBy.userId = :userId")
    int clearCreator(@Param("userId") Long userId);
}
