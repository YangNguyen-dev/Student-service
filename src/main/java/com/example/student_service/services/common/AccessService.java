package com.example.student_service.services.common;

import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.TeacherRepository;
import com.example.student_service.repositories.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Các kiểm tra quyền dùng chung: vai trò của người dùng, GVCN, GV có dạy lớp hay không.
 * Phân quyền theo URL ở SecurityConfig chỉ chặn theo vai trò; quyền trên từng bản ghi kiểm tra ở đây.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AccessService {

    UserRepository userRepository;
    TeacherRepository teacherRepository;
    StudentRepository studentRepository;

    /** userId của người đang đăng nhập (subject của JWT), null khi chạy bởi scheduler. */
    public static Long currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) return null;
        try {
            return Long.valueOf(auth.getName());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public static String displayName(User user) {
        if (user == null) return null;
        return user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() : user.getUsername();
    }

    public static boolean hasRole(User user, Roles role) {
        return user != null && user.getUserRoles() != null && user.getUserRoles().stream()
                .anyMatch(ur -> ur.getRole() != null && ur.getRole().getName() == role);
    }

    public User requireUser(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
    }

    public boolean isAdmin(Long userId) {
        return userId != null && userRepository.findById(userId).map(u -> hasRole(u, Roles.ADMIN)).orElse(false);
    }

    public void requireAdmin(Long userId) {
        if (!isAdmin(userId)) throw new ApiException(ErrorCode.FORBIDDEN);
    }

    public Optional<Teacher> findTeacher(Long userId) {
        return userId == null ? Optional.empty() : teacherRepository.findByUser_UserId(userId);
    }

    public Teacher requireTeacher(Long userId) {
        return findTeacher(userId).orElseThrow(() -> new ApiException(ErrorCode.TEACHER_NOT_FOUND));
    }

    public Optional<Student> findStudent(Long userId) {
        return userId == null ? Optional.empty() : studentRepository.findByUser_UserId(userId);
    }

    public Student requireStudentById(Long studentId) {
        return studentRepository.findById(studentId).orElseThrow(() -> new ApiException(ErrorCode.STUDENT_NOT_FOUND));
    }

    /** GV (theo userId) có phải GVCN của lớp không. */
    public static boolean isHomeroomTeacher(Long teacherUserId, Classroom classroom) {
        return teacherUserId != null && classroom != null && classroom.getHomeroomTeacher() != null
                && teacherUserId.equals(classroom.getHomeroomTeacher().getId());
    }

    /** GV có liên quan tới lớp: chủ nhiệm, được phân công môn hoặc có lịch dạy. */
    public static boolean teachesClass(Teacher teacher, Long classId) {
        return classIdsOf(teacher).contains(classId);
    }

    /** Tập lớp mà GV chủ nhiệm, được phân công hoặc có tiết dạy. */
    public static Set<Long> classIdsOf(Teacher teacher) {
        Set<Long> ids = new LinkedHashSet<>();
        if (teacher == null) return ids;
        if (teacher.getClassroom() != null) ids.add(teacher.getClassroom().getClassId());
        List<ClassSubjectTeacher> assigned = teacher.getClassSubjects();
        if (assigned != null) assigned.forEach(cs -> {
            if (cs.getClassroom() != null) ids.add(cs.getClassroom().getClassId());
        });
        List<Schedule> schedules = teacher.getSchedules();
        if (schedules != null) schedules.forEach(s -> {
            if (s.getClassroom() != null) ids.add(s.getClassroom().getClassId());
        });
        return ids;
    }
}
