package com.example.student_service.repositories;

import com.example.student_service.entities.Classroom;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClassroomRepository extends JpaRepository<Classroom, Long> {

    Optional<Classroom> findByClassroomName(String classroomName);

    Optional<Classroom> findByHomeroomTeacher_Id(Long teacherId);

    /** Kiểm tra trùng tên lớp trong cùng năm học */
    Optional<Classroom> findByClassroomNameAndAcademicYear_Id(String classroomName, Long academicYearId);

    /** Lấy tất cả lớp theo năm học */
    @EntityGraph(attributePaths = {"academicYear", "homeroomTeacher"})
    List<Classroom> findByAcademicYear_Id(Long academicYearId);
}
