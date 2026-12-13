package com.example.student_service.repositories;

import com.example.student_service.entities.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {

    @Modifying
    @Query("UPDATE StudentProfile p SET p.verifiedBy = null WHERE p.verifiedBy.userId = :userId")
    int clearVerifier(@Param("userId") Long userId);
}
