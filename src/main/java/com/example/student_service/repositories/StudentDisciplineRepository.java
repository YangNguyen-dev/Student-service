package com.example.student_service.repositories;

import com.example.student_service.entities.StudentDiscipline;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentDisciplineRepository extends JpaRepository<StudentDiscipline, Long> {

    @EntityGraph(attributePaths = {"academicYear"})
    List<StudentDiscipline> findByStudent_IdOrderByViolationDateDesc(Long studentId);

    @Modifying
    @Query("DELETE FROM StudentDiscipline d WHERE d.student.id = :studentId")
    int deleteAllForStudent(@Param("studentId") Long studentId);

    @Modifying
    @Query("UPDATE StudentDiscipline d SET d.academicYear = null WHERE d.academicYear.id = :yearId")
    int clearAcademicYear(@Param("yearId") Long yearId);
}
