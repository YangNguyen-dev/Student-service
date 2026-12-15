package com.example.student_service.repositories;

import com.example.student_service.entities.StudentReward;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentRewardRepository extends JpaRepository<StudentReward, Long> {

    @EntityGraph(attributePaths = {"academicYear"})
    List<StudentReward> findByStudent_IdOrderByAwardDateDesc(Long studentId);

    @Modifying
    @Query("DELETE FROM StudentReward r WHERE r.student.id = :studentId")
    int deleteAllForStudent(@Param("studentId") Long studentId);

    @Modifying
    @Query("UPDATE StudentReward r SET r.academicYear = null WHERE r.academicYear.id = :yearId")
    int clearAcademicYear(@Param("yearId") Long yearId);
}
