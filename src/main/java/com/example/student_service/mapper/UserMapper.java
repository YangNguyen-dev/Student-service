package com.example.student_service.mapper;

import com.example.student_service.dtos.request.RegisterRequest;
import com.example.student_service.dtos.response.*;
import com.example.student_service.entities.*;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Mapper(componentModel = "spring")
public interface UserMapper {
    User toUser(RegisterRequest request);
    AuthResponse toUserResponse(User user);

    @Mapping(target = "subjectName", source = "subjectname")
    SubjectResponse toSubjectResponse(Subject subject);

    @Mapping(target = "username", source = "user.username")
    @Mapping(target = "fullName", source = "user.fullName")
    @Mapping(target = "email", source = "user.email")
    @Mapping(target = "avatarUrl", source = "user.avatarUrl")
    TeacherResponse toTeacherResponse(Teacher teacher);

    @Mapping(target = "studentId", source = "id")
    @Mapping(target = "username", source = "user.username")
    @Mapping(target = "fullName", source = "user.fullName")
    @Mapping(target = "email", source = "user.email")
    @Mapping(target = "avatarUrl", source = "user.avatarUrl")
    @Mapping(target = "classroomName", expression = "java(student.getClassroom() != null ? student.getClassroom().getClassroomName() : null)")
    @Mapping(target = "classId", expression = "java(student.getClassroom() != null ? student.getClassroom().getClassId() : null)")
    @Mapping(target = "academicYearName", expression = "java(student.getClassroom() != null && student.getClassroom().getAcademicYear() != null ? student.getClassroom().getAcademicYear().getName() : null)")
    StudentResponse toStudentResponse(Student student);

    @Mapping(target = "studentId", source = "student.id")
    @Mapping(target = "studentCode", source = "student.studentCode")
    @Mapping(target = "studentName", expression = "java(grade.getStudent().getUser().getFullName() != null ? grade.getStudent().getUser().getFullName() : grade.getStudent().getUser().getUsername())")
    @Mapping(target = "subjectName", source = "subject.subjectname")
    @Mapping(target = "averageScore", expression = "java(calcAverage(grade))")
    @Mapping(target = "semesterId", expression = "java(grade.getSemester() != null ? grade.getSemester().getId() : null)")
    @Mapping(target = "semesterName", expression = "java(grade.getSemester() != null ? grade.getSemester().getName() + \" - \" + grade.getSemester().getAcademicYear().getName() : null)")
    GradeResponse toGradeResponse(Grade grade);

    default Double calcAverage(Grade g) {
        Double oral = g.getOralScore();
        Double q15 = g.getQuiz15Score();
        Double mid = g.getMidtermScore();
        Double fin = g.getFinalScore();
        if (oral == null || q15 == null || mid == null || fin == null) return null;
        double avg = oral * 0.1 + q15 * 0.1 + mid * 0.3 + fin * 0.5;
        return Math.round(avg * 100.0) / 100.0;
    }

    @Mapping(target = "scheduleId", source = "scheduleId")
    @Mapping(target = "dayOfWeek", source = "day")
    @Mapping(target = "period", source = "period")
    @Mapping(target = "subject", expression = "java(schedule.getSubject() != null ? schedule.getSubject().getSubjectname() : null)")
    @Mapping(target = "teacherName", expression = "java(schedule.getTeacher() != null ? (schedule.getTeacher().getUser().getFullName() != null ? schedule.getTeacher().getUser().getFullName() : schedule.getTeacher().getUser().getUsername()) : null)")
    @Mapping(target = "classroomName", source = "classroom.classroomName")
    @Mapping(target = "subjectId", expression = "java(schedule.getSubject() != null ? schedule.getSubject().getSubjectId() : null)")
    @Mapping(target = "teacherId", expression = "java(schedule.getTeacher() != null ? schedule.getTeacher().getId() : null)")
    @Mapping(target = "classId", source = "classroom.classId")
    @Mapping(target = "semesterId", expression = "java(schedule.getSemester() != null ? schedule.getSemester().getId() : null)")
    @Mapping(target = "semesterName", expression = "java(schedule.getSemester() != null ? schedule.getSemester().getName() + \" - \" + schedule.getSemester().getAcademicYear().getName() : null)")
<<<<<<< HEAD
=======
    @Mapping(target = "roomId", expression = "java(schedule.getRoom() != null ? schedule.getRoom().getRoomId() : null)")
    @Mapping(target = "roomName", expression = "java(schedule.getRoom() != null ? schedule.getRoom().getName() : null)")
    @Mapping(target = "roomType", expression = "java(schedule.getRoom() != null ? schedule.getRoom().getType().name() : null)")
    @Mapping(target = "roomWarnings", ignore = true)
>>>>>>> code/unittest
    ScheduleResponse toScheduleResponse(Schedule schedule);

    @Mapping(target = "homeroomTeacher", expression = "java(classroom.getHomeroomTeacher() != null ? (classroom.getHomeroomTeacher().getUser().getFullName() != null ? classroom.getHomeroomTeacher().getUser().getFullName() : classroom.getHomeroomTeacher().getUser().getUsername()) : null)")
    @Mapping(target = "homeroomTeacherId", expression = "java(classroom.getHomeroomTeacher() != null ? classroom.getHomeroomTeacher().getId() : null)")
    @Mapping(target = "studentCount", expression = "java(classroom.getStudents() != null ? classroom.getStudents().size() : 0)")
    @Mapping(target = "subjectTeachers", expression = "java(mapSubjectTeachers(classroom))")
    @Mapping(target = "academicYearId", expression = "java(classroom.getAcademicYear() != null ? classroom.getAcademicYear().getId() : null)")
    @Mapping(target = "academicYearName", expression = "java(classroom.getAcademicYear() != null ? classroom.getAcademicYear().getName() : null)")
    ClassroomResponse toClassroomResponse(Classroom classroom);

    default List<SubjectTeacherResponse> mapSubjectTeachers(Classroom classroom) {
        if (classroom.getClassSubjectTeachers() == null) return Collections.emptyList();
        return classroom.getClassSubjectTeachers().stream().map(cst -> {
            SubjectTeacherResponse.SubjectTeacherResponseBuilder builder = SubjectTeacherResponse.builder()
                    .subjectId(cst.getSubject().getSubjectId())
                    .subjectName(cst.getSubject().getSubjectname());
            if (cst.getTeacher() != null) {
                builder.teacherId(cst.getTeacher().getId())
                        .teacherCode(cst.getTeacher().getTeacherCode())
                        .teacherName(cst.getTeacher().getUser().getFullName() != null
                                ? cst.getTeacher().getUser().getFullName()
                                : cst.getTeacher().getUser().getUsername());
            }
            return builder.build();
        }).collect(Collectors.toList());
    }

    @Mapping(target = "student.id", source = "studentId")
    Grade toGrade(com.example.student_service.dtos.request.EnterGradeRequest request);

    // ===== Academic Year & Semester Mappers =====

    @Mapping(target = "startDate", expression = "java(ay.getStartDate() != null ? ay.getStartDate().toString() : null)")
    @Mapping(target = "endDate", expression = "java(ay.getEndDate() != null ? ay.getEndDate().toString() : null)")
    @Mapping(target = "semesters", expression = "java(mapSemesters(ay))")
    AcademicYearResponse toAcademicYearResponse(AcademicYear ay);

    default List<SemesterResponse> mapSemesters(AcademicYear ay) {
        if (ay.getSemesters() == null) return Collections.emptyList();
        return ay.getSemesters().stream().map(this::toSemesterResponse).collect(Collectors.toList());
    }

    @Mapping(target = "academicYearId", source = "academicYear.id")
    @Mapping(target = "academicYearName", source = "academicYear.name")
    @Mapping(target = "startDate", expression = "java(semester.getStartDate() != null ? semester.getStartDate().toString() : null)")
    @Mapping(target = "endDate", expression = "java(semester.getEndDate() != null ? semester.getEndDate().toString() : null)")
<<<<<<< HEAD
=======
    @Mapping(target = "gradeLockDate", expression = "java(semester.getGradeLockDate() != null ? semester.getGradeLockDate().toString() : null)")
    @Mapping(target = "isGradeLocked", expression = "java(semester.getGradeLockDate() != null && !java.time.LocalDate.now().isBefore(semester.getGradeLockDate()))")
>>>>>>> code/unittest
    SemesterResponse toSemesterResponse(Semester semester);
}