package com.example.student_service.repositories;

import com.example.student_service.entities.Semester;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SemesterRepository extends JpaRepository<Semester, Long> {

    /** Lấy học kỳ đang hoạt động */
    @EntityGraph(attributePaths = {"academicYear"})
    Optional<Semester> findByIsCurrentTrue();

    /** Lấy tất cả học kỳ của năm học */
    @EntityGraph(attributePaths = {"academicYear"})
    List<Semester> findByAcademicYear_Id(Long academicYearId);

    /** Tìm theo tên + năm học (kiểm tra trùng) */
    Optional<Semester> findByNameAndAcademicYear_Id(String name, Long academicYearId);

    /** Bỏ tất cả is_current trước khi set kỳ mới */
    @Modifying
    @Query("UPDATE Semester s SET s.isCurrent = false WHERE s.isCurrent = true")
    void clearAllCurrent();

    /** Lấy tất cả kèm thông tin năm học */
    @EntityGraph(attributePaths = {"academicYear"})
    List<Semester> findAll();

    /** Lấy tất cả sắp xếp theo năm giảm dần, tên tăng dần */
    @EntityGraph(attributePaths = {"academicYear"})
    List<Semester> findAllByOrderByAcademicYear_NameDescNameAsc();
}
