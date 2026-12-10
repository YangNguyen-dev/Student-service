package com.example.student_service.repositories;

import com.example.student_service.entities.Conduct;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConductRepository extends JpaRepository<Conduct, Long> {

    Optional<Conduct> findByStudent_IdAndSemester_Id(Long studentId, Long semesterId);

    @EntityGraph(attributePaths = {"student", "semester"})
    List<Conduct> findByStudent_Classroom_ClassIdAndSemester_Id(Long classId, Long semesterId);

    @EntityGraph(attributePaths = {"semester"})
    List<Conduct> findByStudent_Id(Long studentId);

    @Modifying
    @Query("DELETE FROM Conduct c WHERE c.student.id = :studentId")
    int deleteAllForStudent(@Param("studentId") Long studentId);
}
