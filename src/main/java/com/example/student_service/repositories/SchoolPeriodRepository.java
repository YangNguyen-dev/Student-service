package com.example.student_service.repositories;

import com.example.student_service.entities.SchoolPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SchoolPeriodRepository extends JpaRepository<SchoolPeriod, Integer> {
    List<SchoolPeriod> findAllByOrderByPeriodNumberAsc();
}
