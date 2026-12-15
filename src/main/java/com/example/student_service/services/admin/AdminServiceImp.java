package com.example.student_service.services.admin;

import com.example.student_service.dtos.request.AcademicYearRequest;
import com.example.student_service.dtos.request.ClassroomRequest;
import com.example.student_service.dtos.request.SemesterRequest;
import com.example.student_service.dtos.request.SubjectRequest;
import com.example.student_service.entities.*;

import java.util.List;

public interface AdminServiceImp {

    // ===== User Management =====
    List<User> getAllUsers();
    User getUserById(Long userId);
    void deleteUser(Long userId);
    void resetPassword(Long userId);
    /** Khóa tài khoản. actorUserId = admin đang thao tác (không được tự khóa mình). */
    void banUser(Long userId, Long actorUserId);
    void unbanUser(Long userId);

    // ===== Registration Approval =====
    List<User> getPendingRegistrations();
    void approveRegistration(Long userId);
    void rejectRegistration(Long userId, String reason);

    // ===== Student Management =====
    List<Student> getAllStudents();
    Student getStudentById(Long studentId);
    void assignStudentToClass(Long studentId, Long classId);
    void removeStudentFromClass(Long studentId);

    // ===== Teacher Management =====
    List<Teacher> getAllTeachers();
    Teacher getTeacherById(Long teacherId);
    void assignTeacherToSubject(Long teacherId, Long subjectId);

    // ===== Classroom Management =====
    List<Classroom> getAllClassrooms();
    List<Classroom> getClassroomsByYear(Long academicYearId);
    Classroom getClassroomById(Long classId);
    Classroom createClassroom(ClassroomRequest request);
    Classroom updateClassroom(Long classId, ClassroomRequest request);
    void deleteClassroom(Long classId);
    void setHomeroomTeacher(Long classId, Long teacherId);
    void removeHomeroomTeacher(Long classId);
    void assignSubjectTeacher(Long classId, Long subjectId, Long teacherId);
    void removeSubjectTeacher(Long classId, Long subjectId);

    // ===== Subject Management =====
    List<Subject> getAllSubjects();
    Subject getSubjectById(Long subjectId);
    Subject createSubject(SubjectRequest request);
    Subject updateSubject(Long subjectId, SubjectRequest request);
    void deleteSubject(Long subjectId);

    // ===== Schedule Management =====
    List<Schedule> getAllSchedules();
    List<Schedule> getSchedulesByClass(Long classId);
    List<Schedule> getSchedulesByClassAndSemester(Long classId, Long semesterId);
    Schedule createSchedule(com.example.student_service.dtos.request.ScheduleRequest request);
    Schedule updateSchedule(Long scheduleId, com.example.student_service.dtos.request.ScheduleRequest request);
    void deleteSchedule(Long scheduleId);

    // ===== Academic Year Management =====
    List<AcademicYear> getAllAcademicYears();
    AcademicYear getAcademicYearById(Long id);
    AcademicYear createAcademicYear(AcademicYearRequest request);
    AcademicYear updateAcademicYear(Long id, AcademicYearRequest request);
    void deleteAcademicYear(Long id);

    // ===== Semester Management =====
    List<Semester> getAllSemesters();
    List<Semester> getSemestersByYear(Long academicYearId);
    Semester getSemesterById(Long id);
    Semester createSemester(SemesterRequest request);
    Semester updateSemester(Long id, SemesterRequest request);
    void deleteSemester(Long id);
    Semester setCurrentSemester(Long id);
    Semester getCurrentSemester();
}

