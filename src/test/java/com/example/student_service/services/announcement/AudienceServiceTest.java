package com.example.student_service.services.announcement;

import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.ClassroomRepository;
import com.example.student_service.repositories.SemesterRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.UserRepository;
import com.example.student_service.services.common.AccessService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AudienceServiceTest {

    @Mock UserRepository userRepository;
    @Mock ClassroomRepository classroomRepository;
    @Mock StudentRepository studentRepository;
    @Mock SemesterRepository semesterRepository;
    @Mock AccessService accessService;

    @InjectMocks AudienceService service;

    @Test
    void studentCannotSendAnnouncements() {
        when(accessService.requireUser(11L)).thenReturn(user(11L, Roles.STUDENT));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.validate(11L, Announcement.Scope.ALL, List.of()));

        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
    }

    @Test
    void teacherCannotSendToWholeGrade() {
        when(accessService.requireUser(2L)).thenReturn(user(2L, Roles.TEACHER));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.validate(2L, Announcement.Scope.GRADE, List.of("10")));

        assertEquals(ErrorCode.AUDIENCE_NOT_ALLOWED, ex.getErrorCode());
    }

    @Test
    void teacherCannotSendToClassTheyDoNotTeach() {
        Classroom own = Classroom.builder().classId(1L).classroomName("10A1").build();
        when(accessService.requireUser(2L)).thenReturn(user(2L, Roles.TEACHER));
        when(accessService.requireTeacher(2L)).thenReturn(Teacher.builder().id(2L).classroom(own).build());

        ApiException ex = assertThrows(ApiException.class,
                () -> service.validate(2L, Announcement.Scope.CLASS, List.of("7")));

        assertEquals(ErrorCode.AUDIENCE_NOT_ALLOWED, ex.getErrorCode());
    }

    @Test
    void teacherCannotSendToStudentOutsideTheirClasses() {
        Classroom own = Classroom.builder().classId(1L).build();
        Classroom other = Classroom.builder().classId(2L).build();
        when(accessService.requireUser(2L)).thenReturn(user(2L, Roles.TEACHER));
        when(accessService.requireTeacher(2L)).thenReturn(Teacher.builder().id(2L).classroom(own).build());
        when(userRepository.findById(20L)).thenReturn(Optional.of(user(20L, Roles.STUDENT)));
        when(accessService.findStudent(20L)).thenReturn(Optional.of(Student.builder().id(20L).classroom(other).build()));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.validate(2L, Announcement.Scope.USER, List.of("20")));

        assertEquals(ErrorCode.AUDIENCE_NOT_ALLOWED, ex.getErrorCode());
    }

    @Test
    void scopeOtherThanAllNeedsValues() {
        when(accessService.requireUser(1L)).thenReturn(user(1L, Roles.ADMIN));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.validate(1L, Announcement.Scope.CLASS, List.of(" ")));

        assertEquals(ErrorCode.AUDIENCE_EMPTY, ex.getErrorCode());
    }

    @Test
    void adminGradeScopeIsNormalisedAndValidated() {
        when(accessService.requireUser(1L)).thenReturn(user(1L, Roles.ADMIN));

        AudienceService.Audience a = service.validate(1L, Announcement.Scope.GRADE, List.of("10", "11", "10"));
        assertEquals("10,11", a.value());
        assertEquals("Khối 10, 11", a.label());

        ApiException ex = assertThrows(ApiException.class,
                () -> service.validate(1L, Announcement.Scope.GRADE, List.of("13")));
        assertEquals(ErrorCode.INVALID_REQUEST, ex.getErrorCode());
    }

    @Test
    void teacherMaySendToOwnClass() {
        Classroom own = Classroom.builder().classId(1L).classroomName("10A1").build();
        when(accessService.requireUser(2L)).thenReturn(user(2L, Roles.TEACHER));
        when(accessService.requireTeacher(2L)).thenReturn(Teacher.builder().id(2L).classroom(own).build());
        when(classroomRepository.findById(1L)).thenReturn(Optional.of(own));

        AudienceService.Audience a = service.validate(2L, Announcement.Scope.CLASS, List.of("1"));

        assertEquals("1", a.value());
        assertEquals("Lớp 10A1", a.label());
    }

    static User user(Long id, Roles role) {
        User u = User.builder().userId(id).username("u" + id).userRoles(new ArrayList<>()).build();
        u.getUserRoles().add(UserRole.builder().user(u).role(Role.builder().name(role).build()).build());
        return u;
    }
}
