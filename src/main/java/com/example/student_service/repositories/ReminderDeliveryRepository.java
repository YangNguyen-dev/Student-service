package com.example.student_service.repositories;

import com.example.student_service.entities.ReminderDelivery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReminderDeliveryRepository extends JpaRepository<ReminderDelivery, Long> {

    boolean existsByEventIdAndVersionAndOffsetMinutes(Long eventId, Integer version, Integer offsetMinutes);

    List<ReminderDelivery> findByEventIdOrderBySentAtDesc(Long eventId);
}
