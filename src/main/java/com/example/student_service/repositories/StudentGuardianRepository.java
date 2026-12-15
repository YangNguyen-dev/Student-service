package com.example.student_service.repositories;

import com.example.student_service.entities.StudentGuardian;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentGuardianRepository extends JpaRepository<StudentGuardian, Long> {

    List<StudentGuardian> findByStudent_IdOrderByGuardianIdAsc(Long studentId);

    @Modifying
    @Query("DELETE FROM StudentGuardian g WHERE g.student.id = :studentId")
    int deleteAllForStudent(@Param("studentId") Long studentId);
}
