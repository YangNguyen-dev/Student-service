package com.example.student_service.repositories;

import com.example.student_service.entities.LeaveRequest;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    @EntityGraph(attributePaths = {"requester", "classroom", "reviewedBy"})
    List<LeaveRequest> findByRequester_UserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"requester", "classroom", "reviewedBy"})
    List<LeaveRequest> findByRequester_UserIdAndStatusIn(Long userId, Collection<LeaveRequest.Status> statuses);

    @EntityGraph(attributePaths = {"requester", "classroom", "reviewedBy"})
    List<LeaveRequest> findByRequesterRoleAndClassroom_ClassIdOrderByCreatedAtDesc(LeaveRequest.RequesterRole role, Long classId);

    @EntityGraph(attributePaths = {"requester", "classroom", "reviewedBy"})
    List<LeaveRequest> findByRequesterRoleOrderByCreatedAtDesc(LeaveRequest.RequesterRole role);

    @EntityGraph(attributePaths = {"requester", "classroom", "reviewedBy"})
    List<LeaveRequest> findAllByOrderByCreatedAtDesc();

    /** Đơn đã duyệt mà kỳ nghỉ đã kết thúc → COMPLETED. */
    @Modifying
    @Query("UPDATE LeaveRequest l SET l.status = 'COMPLETED' WHERE l.status = 'APPROVED' AND l.endDate < :today")
    int completeEnded(@Param("today") LocalDate today);

    @Query("SELECT l FROM LeaveRequest l WHERE l.requester.userId = :userId")
    List<LeaveRequest> findAllOfUser(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE LeaveRequest l SET l.reviewedBy = null WHERE l.reviewedBy.userId = :userId")
    int clearReviewer(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE LeaveRequest l SET l.classroom = null WHERE l.classroom.classId = :classId")
    int clearClassroom(@Param("classId") Long classId);
}
