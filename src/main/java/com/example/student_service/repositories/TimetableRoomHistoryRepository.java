package com.example.student_service.repositories;

import com.example.student_service.entities.TimetableRoomHistory;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TimetableRoomHistoryRepository extends JpaRepository<TimetableRoomHistory, Long> {

    List<TimetableRoomHistory> findByScheduleIdOrderByChangedAtDesc(Long scheduleId);

    List<TimetableRoomHistory> findAllByOrderByChangedAtDesc(Pageable pageable);

    boolean existsByOldRoomIdOrNewRoomId(Long oldRoomId, Long newRoomId);
}
