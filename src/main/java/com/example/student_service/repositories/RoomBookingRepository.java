package com.example.student_service.repositories;

import com.example.student_service.entities.RoomBooking;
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
public interface RoomBookingRepository extends JpaRepository<RoomBooking, Long> {

    @EntityGraph(attributePaths = {"room", "teacher", "teacher.user", "reviewedBy"})
    List<RoomBooking> findByTeacher_IdOrderByBookingDateDescPeriodFromAsc(Long teacherId);

    @EntityGraph(attributePaths = {"room", "teacher", "teacher.user", "reviewedBy"})
    List<RoomBooking> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"room", "teacher", "teacher.user", "reviewedBy"})
    List<RoomBooking> findByStatusOrderByBookingDateAscPeriodFromAsc(RoomBooking.Status status);

    /** Booking của phòng trong một ngày theo các trạng thái (để kiểm tra trùng / vẽ lịch phòng). */
    @EntityGraph(attributePaths = {"room", "teacher", "teacher.user"})
    List<RoomBooking> findByRoom_RoomIdAndBookingDateAndStatusIn(Long roomId, LocalDate date, Collection<RoomBooking.Status> statuses);

    @EntityGraph(attributePaths = {"room", "teacher", "teacher.user"})
    List<RoomBooking> findByRoom_RoomIdAndBookingDateBetweenAndStatusIn(Long roomId, LocalDate from, LocalDate to,
                                                                       Collection<RoomBooking.Status> statuses);

    @EntityGraph(attributePaths = {"room", "teacher", "teacher.user"})
    List<RoomBooking> findByRoom_RoomIdAndBookingDateGreaterThanEqualAndStatusIn(Long roomId, LocalDate from,
                                                                                 Collection<RoomBooking.Status> statuses);

    List<RoomBooking> findByBookingDateBetweenAndStatusIn(LocalDate from, LocalDate to, Collection<RoomBooking.Status> statuses);

    boolean existsByRoom_RoomId(Long roomId);

    /** Booking đã duyệt mà ngày sử dụng đã qua → COMPLETED. */
    @Modifying
    @Query("UPDATE RoomBooking b SET b.status = 'COMPLETED' WHERE b.status = 'APPROVED' AND b.bookingDate < :today")
    int completePast(@Param("today") LocalDate today);

    @Modifying
    @Query("DELETE FROM RoomBooking b WHERE b.teacher.id = :teacherId")
    int deleteAllForTeacher(@Param("teacherId") Long teacherId);

    @Modifying
    @Query("UPDATE RoomBooking b SET b.reviewedBy = null WHERE b.reviewedBy.userId = :userId")
    int clearReviewer(@Param("userId") Long userId);
}
