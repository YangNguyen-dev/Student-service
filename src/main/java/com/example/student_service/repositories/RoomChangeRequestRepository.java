package com.example.student_service.repositories;

import com.example.student_service.entities.RoomChangeRequest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RoomChangeRequestRepository extends JpaRepository<RoomChangeRequest, Long> {

    @EntityGraph(attributePaths = {"schedule", "schedule.classroom", "schedule.subject", "schedule.semester",
            "fromRoom", "toRoom", "requestedBy", "requestedBy.user", "reviewedBy"})
    List<RoomChangeRequest> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"schedule", "schedule.classroom", "schedule.subject", "schedule.semester",
            "fromRoom", "toRoom", "requestedBy", "requestedBy.user", "reviewedBy"})
    List<RoomChangeRequest> findByRequestedBy_IdOrderByCreatedAtDesc(Long teacherId);

    boolean existsBySchedule_ScheduleIdAndStatus(Long scheduleId, RoomChangeRequest.Status status);

    boolean existsByFromRoom_RoomIdOrToRoom_RoomId(Long fromRoomId, Long toRoomId);

    @Modifying
    @Query("DELETE FROM RoomChangeRequest r WHERE r.schedule.scheduleId = :scheduleId")
    int deleteAllForSchedule(@Param("scheduleId") Long scheduleId);

    @Modifying
    @Query("DELETE FROM RoomChangeRequest r WHERE r.requestedBy.id = :teacherId")
    int deleteAllForTeacher(@Param("teacherId") Long teacherId);

    @Modifying
    @Query("UPDATE RoomChangeRequest r SET r.reviewedBy = null WHERE r.reviewedBy.userId = :userId")
    int clearReviewer(@Param("userId") Long userId);
}
