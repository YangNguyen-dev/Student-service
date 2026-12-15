package com.example.student_service.services.admin;

import com.example.student_service.dtos.request.SemesterRequest;
import com.example.student_service.entities.AcademicYear;
<<<<<<< HEAD
import com.example.student_service.entities.Semester;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
=======
import com.example.student_service.entities.Role;
import com.example.student_service.entities.Semester;
import com.example.student_service.entities.Student;
import com.example.student_service.entities.User;
import com.example.student_service.entities.UserRole;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.notification.NotificationServiceImp;
>>>>>>> code/unittest
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

<<<<<<< HEAD
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
=======
import java.util.ArrayList;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
>>>>>>> code/unittest
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock UserRepository userRepository;
    @Mock StudentRepository studentRepository;
    @Mock TeacherRepository teacherRepository;
    @Mock ClassroomRepository classroomRepository;
    @Mock SubjectRepository subjectRepository;
    @Mock ClassSubjectTeacherRepository classSubjectTeacherRepository;
    @Mock ScheduleRepository scheduleRepository;
    @Mock AcademicYearRepository academicYearRepository;
    @Mock SemesterRepository semesterRepository;
    @Mock org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    @Mock GradeRepository gradeRepository;
<<<<<<< HEAD

    @InjectMocks AdminService adminService;

=======
    @Mock RoleRepository roleRepository;
    @Mock NotificationServiceImp notificationService;
    @Mock NotificationRepository notificationRepository;
    @Mock ConductRepository conductRepository;
    @Mock com.example.student_service.services.room.RoomAvailabilityService roomAvailabilityService;
    @Mock com.example.student_service.services.room.ScheduleRoomService scheduleRoomService;
    @Mock com.example.student_service.services.room.TimetableEventService timetableEventService;
    @Mock com.example.student_service.services.common.DataCleanupService dataCleanupService;

    @InjectMocks AdminService adminService;

    // ===== Học kỳ =====

>>>>>>> code/unittest
    @Test
    void updateSemesterRejectsDuplicateNameInAcademicYear() {
        Semester current = Semester.builder().id(1L).build();
        Semester duplicate = Semester.builder().id(2L).build();
        when(semesterRepository.findById(1L)).thenReturn(Optional.of(current));
        when(academicYearRepository.findById(10L)).thenReturn(Optional.of(AcademicYear.builder().id(10L).build()));
        when(semesterRepository.findByNameAndAcademicYear_Id("Semester 1", 10L))
                .thenReturn(Optional.of(duplicate));
<<<<<<< HEAD
        SemesterRequest request = new SemesterRequest("Semester 1", 10L, null, null);
=======
        SemesterRequest request = new SemesterRequest("Semester 1", 10L, null, null, null);
>>>>>>> code/unittest

        ApiException exception = assertThrows(
                ApiException.class, () -> adminService.updateSemester(1L, request));

        assertEquals(ErrorCode.SEMESTER_EXISTS, exception.getErrorCode());
        verify(semesterRepository, never()).save(any());
    }

    @Test
    void updateSemesterAllowsKeepingItsOwnName() {
        Semester current = Semester.builder().id(1L).build();
        when(semesterRepository.findById(1L)).thenReturn(Optional.of(current));
        when(academicYearRepository.findById(10L)).thenReturn(Optional.of(AcademicYear.builder().id(10L).build()));
        when(semesterRepository.findByNameAndAcademicYear_Id("Semester 1", 10L))
                .thenReturn(Optional.of(current));
        when(semesterRepository.save(current)).thenReturn(current);
<<<<<<< HEAD
        SemesterRequest request = new SemesterRequest("Semester 1", 10L, null, null);
=======
        SemesterRequest request = new SemesterRequest("Semester 1", 10L, null, null, null);
>>>>>>> code/unittest

        Semester updated = adminService.updateSemester(1L, request);

        assertSame(current, updated);
        verify(semesterRepository).save(current);
    }
<<<<<<< HEAD
=======

    @Test
    void createSemesterTreatsBlankDatesAsEmpty() {
        when(academicYearRepository.findById(10L)).thenReturn(Optional.of(AcademicYear.builder().id(10L).build()));
        when(semesterRepository.findByNameAndAcademicYear_Id("Học kỳ 1", 10L)).thenReturn(Optional.empty());
        when(semesterRepository.save(any(Semester.class))).thenAnswer(inv -> inv.getArgument(0));
        SemesterRequest request = new SemesterRequest("Học kỳ 1", 10L, "", " ", "2026-06-30");

        Semester created = adminService.createSemester(request);

        assertNull(created.getStartDate());
        assertNull(created.getEndDate());
        assertEquals(java.time.LocalDate.of(2026, 6, 30), created.getGradeLockDate());
    }

    // ===== Khóa tài khoản =====

    @Test
    void banUserRejectsBanningSelf() {
        ApiException exception = assertThrows(ApiException.class, () -> adminService.banUser(1L, 1L));

        assertEquals(ErrorCode.CANNOT_BAN_SELF, exception.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void banUserRejectsBanningAnotherAdmin() {
        User admin = userWithRole(2L, Roles.ADMIN);
        when(userRepository.findById(2L)).thenReturn(Optional.of(admin));

        ApiException exception = assertThrows(ApiException.class, () -> adminService.banUser(2L, 1L));

        assertEquals(ErrorCode.CANNOT_BAN_ADMIN, exception.getErrorCode());
        assertFalse(admin.getIsBanned());
        verify(userRepository, never()).save(any());
    }

    @Test
    void banUserLocksStudentAccount() {
        User student = userWithRole(3L, Roles.STUDENT);
        when(userRepository.findById(3L)).thenReturn(Optional.of(student));

        adminService.banUser(3L, 1L);

        assertTrue(student.getIsBanned());
        verify(userRepository).save(student);
        verify(notificationService).create(eq(student), anyString(), anyString(), eq("ACCOUNT_BANNED"), any());
    }

    // ===== Xóa user / từ chối đăng ký =====

    @Test
    void deleteUserRemovesNotificationsAndConductsFirst() {
        Student student = Student.builder().id(5L).build();
        when(userRepository.existsById(5L)).thenReturn(true);
        when(studentRepository.findByUser_UserId(5L)).thenReturn(Optional.of(student));
        when(teacherRepository.findByUser_UserId(5L)).thenReturn(Optional.empty());

        adminService.deleteUser(5L);

        var order = inOrder(notificationRepository, dataCleanupService, conductRepository, studentRepository, userRepository);
        order.verify(notificationRepository).deleteAllForUser(5L);
        order.verify(dataCleanupService).beforeDeleteUser(5L); // đơn nghỉ, mượn phòng, hồ sơ... trước khi xóa user
        order.verify(conductRepository).deleteAllForStudent(5L);
        order.verify(studentRepository).delete(student);
        order.verify(userRepository).deleteById(5L);
    }

    @Test
    void rejectRegistrationStoresReasonOnUser() {
        User pending = User.builder().userId(7L).status("PENDING").build();
        when(userRepository.findById(7L)).thenReturn(Optional.of(pending));

        adminService.rejectRegistration(7L, "  Sai họ tên  ");

        assertEquals("REJECTED", pending.getStatus());
        assertEquals("Sai họ tên", pending.getRejectionReason());
        verify(userRepository).save(pending);
    }

    private static User userWithRole(Long id, Roles roleName) {
        User user = User.builder().userId(id).username("u" + id).userRoles(new ArrayList<>()).build();
        user.getUserRoles().add(UserRole.builder().user(user).role(Role.builder().name(roleName).build()).build());
        return user;
    }
>>>>>>> code/unittest
}
