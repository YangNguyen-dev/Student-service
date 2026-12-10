package com.example.student_service.services.conduct;

import com.example.student_service.dtos.request.ConductRequest;
import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class ConductService implements ConductServiceImp {

    ConductRepository conductRepository;
    TeacherRepository teacherRepository;
    StudentRepository studentRepository;
    SemesterRepository semesterRepository;

    private static final Set<String> VALID_RATINGS = Set.of("TOT", "KHA", "TB", "YEU");

    @Override
    @Transactional
    public Conduct setConduct(Long teacherUserId, ConductRequest request) {
        if (request.getRating() == null || !VALID_RATINGS.contains(request.getRating())) {
            throw new ApiException(ErrorCode.INVALID_CONDUCT_RATING);
        }
        Teacher teacher = teacherRepository.findByUser_UserId(teacherUserId)
                .orElseThrow(() -> new ApiException(ErrorCode.TEACHER_NOT_FOUND));
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ApiException(ErrorCode.STUDENT_NOT_FOUND));
        Semester semester = semesterRepository.findById(request.getSemesterId())
                .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));

        // Chỉ GVCN của lớp HS mới được chấm hạnh kiểm
        if (student.getClassroom() == null) {
            throw new ApiException(ErrorCode.STUDENT_NO_CLASS);
        }
        Classroom classroom = student.getClassroom();
        if (classroom.getHomeroomTeacher() == null
                || !classroom.getHomeroomTeacher().getId().equals(teacher.getId())) {
            throw new ApiException(ErrorCode.NOT_TEACHING_CLASS);
        }

        Conduct conduct = conductRepository
                .findByStudent_IdAndSemester_Id(student.getId(), semester.getId())
                .orElseGet(() -> Conduct.builder()
                        .student(student)
                        .semester(semester)
                        .build());
        conduct.setRating(request.getRating());
        conduct.setNote(request.getNote());
        return conductRepository.save(conduct);
    }

    @Override
    public List<Conduct> listHomeroomConduct(Long teacherUserId, Long semesterId) {
        Teacher teacher = teacherRepository.findByUser_UserId(teacherUserId)
                .orElseThrow(() -> new ApiException(ErrorCode.TEACHER_NOT_FOUND));
        Classroom homeroom = teacher.getClassroom();
        if (homeroom == null) {
            throw new ApiException(ErrorCode.CLASSROOM_NOT_FOUND);
        }
        Long resolved = semesterId != null ? semesterId :
                semesterRepository.findByIsCurrentTrue().map(Semester::getId)
                        .orElseThrow(() -> new ApiException(ErrorCode.NO_CURRENT_SEMESTER));
        return conductRepository.findByStudent_Classroom_ClassIdAndSemester_Id(
                homeroom.getClassId(), resolved);
    }

    @Override
    public List<Conduct> listMyConduct(Long studentUserId, Long semesterId) {
        if (semesterId != null) {
            return conductRepository.findByStudent_IdAndSemester_Id(studentUserId, semesterId)
                    .map(List::of).orElse(List.of());
        }
        return conductRepository.findByStudent_Id(studentUserId);
    }
}
