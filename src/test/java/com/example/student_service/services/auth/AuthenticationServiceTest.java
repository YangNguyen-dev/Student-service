package com.example.student_service.services.auth;

import com.example.student_service.config.JwtProperties;
import com.example.student_service.dtos.request.LoginRequest;
import com.example.student_service.dtos.request.RegisterRequest;
import com.example.student_service.dtos.response.AuthResponse;
import com.example.student_service.entities.Role;
<<<<<<< HEAD
import com.example.student_service.entities.Student;
=======
>>>>>>> code/unittest
import com.example.student_service.entities.User;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.mapper.UserMapper;
import com.example.student_service.repositories.RoleRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.TeacherRepository;
import com.example.student_service.repositories.UserRepository;
<<<<<<< HEAD
=======
import com.example.student_service.repositories.NotificationRepository;
import com.example.student_service.services.notification.NotificationServiceImp;
>>>>>>> code/unittest
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.Optional;

<<<<<<< HEAD
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
=======
import static org.junit.jupiter.api.Assertions.*;
>>>>>>> code/unittest
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    @Mock UserRepository repo;
    @Mock UserMapper mapper;
    @Mock JwtProperties jwtProperties;
    @Mock RoleRepository roleRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock StudentRepository studentRepository;
    @Mock TeacherRepository teacherRepository;
<<<<<<< HEAD
=======
    @Mock NotificationServiceImp notificationService;
    @Mock NotificationRepository notificationRepository;
>>>>>>> code/unittest

    @InjectMocks AuthenticationService authenticationService;

    private void stubJwtProperties() {
        when(jwtProperties.getSignerKey()).thenReturn("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
        when(jwtProperties.getAccessTokenExpirationMs()).thenReturn(60L);
        when(jwtProperties.getRefreshTokenExpirationMs()).thenReturn(1L);
    }

<<<<<<< HEAD
    @Test
    void registerCreatesStudentAndReturnsTokens() {
        stubJwtProperties();
        RegisterRequest request = new RegisterRequest(
                "new-student", "New Student", "plain-password", "student@example.com", null);
=======
    /** Đăng ký mới → user PENDING, không token, chưa tạo Student/Teacher (đợi admin duyệt). */
    private User stubNewRegistration(RegisterRequest request) {
>>>>>>> code/unittest
        User user = User.builder()
                .username(request.getUsername())
                .fullName(request.getFullName())
                .email(request.getEmail())
                .build();
<<<<<<< HEAD
        Role studentRole = Role.builder().name(Roles.STUDENT).build();

        when(repo.existsByUsername(request.getUsername())).thenReturn(false);
        when(mapper.toUser(request)).thenReturn(user);
        when(passwordEncoder.encode(request.getPassword())).thenReturn("encoded-password");
        when(roleRepository.findByName(Roles.STUDENT)).thenReturn(Optional.of(studentRole));
=======
        when(repo.findByUsername(request.getUsername())).thenReturn(Optional.empty());
        when(repo.findByEmail(request.getEmail())).thenReturn(Optional.empty());
        when(mapper.toUser(request)).thenReturn(user);
        when(passwordEncoder.encode(request.getPassword())).thenReturn("encoded-password");
>>>>>>> code/unittest
        when(repo.save(user)).thenAnswer(invocation -> {
            user.setUserId(42L);
            return user;
        });
<<<<<<< HEAD
=======
        return user;
    }

    @Test
    void registerCreatesPendingStudentWithoutTokens() {
        RegisterRequest request = new RegisterRequest(
                "new-student", "New Student", "plain-password", "student@example.com", null);
        User user = stubNewRegistration(request);
>>>>>>> code/unittest

        AuthResponse response = authenticationService.register(request);

        assertEquals("new-student", response.getUsername());
<<<<<<< HEAD
        assertEquals("New Student", response.getFullName());
        assertEquals("STUDENT", response.getRole());
        assertNotNull(response.getToken());
        assertNotNull(response.getRefreshToken());
        assertEquals("encoded-password", user.getPasswordHash());
        assertEquals(1, user.getUserRoles().size());

        verify(studentRepository).save(any(Student.class));
        verify(teacherRepository, never()).save(any());
        verify(repo).save(user);
=======
        assertEquals("PENDING", response.getRole());
        assertNull(response.getToken());
        assertEquals("PENDING", user.getStatus());
        assertEquals("STUDENT", user.getRequestedRole());
        assertEquals("encoded-password", user.getPasswordHash());
        verifyNoInteractions(studentRepository, teacherRepository);
    }

    @Test
    void registerAcceptsTeacherRole() {
        RegisterRequest request = new RegisterRequest(
                "new-teacher", "New Teacher", "plain-password", "teacher@example.com", "teacher");
        User user = stubNewRegistration(request);

        authenticationService.register(request);

        assertEquals("TEACHER", user.getRequestedRole());
        assertEquals("PENDING", user.getStatus());
>>>>>>> code/unittest
    }

    @Test
    void registerRejectsExistingUsername() {
        RegisterRequest request = new RegisterRequest(
                "existing", "Existing User", "password", "existing@example.com", null);
<<<<<<< HEAD
        when(repo.existsByUsername(request.getUsername())).thenReturn(true);
=======
        when(repo.findByUsername(request.getUsername()))
                .thenReturn(Optional.of(User.builder().userId(1L).status("APPROVED").build()));
>>>>>>> code/unittest

        ApiException exception = assertThrows(
                ApiException.class, () -> authenticationService.register(request));

        assertEquals(ErrorCode.USER_EXISTS, exception.getErrorCode());
        verifyNoInteractions(mapper, passwordEncoder, roleRepository, studentRepository, teacherRepository);
    }

    @Test
    void registerRejectsAdminRole() {
        RegisterRequest request = new RegisterRequest(
                "attacker", "Attacker", "password", "attacker@example.com", Roles.ADMIN.name());
<<<<<<< HEAD
        when(repo.existsByUsername(request.getUsername())).thenReturn(false);
=======
        when(repo.findByUsername(request.getUsername())).thenReturn(Optional.empty());
        when(repo.findByEmail(request.getEmail())).thenReturn(Optional.empty());
>>>>>>> code/unittest

        ApiException exception = assertThrows(
                ApiException.class, () -> authenticationService.register(request));

        assertEquals(ErrorCode.INVALID_ROLE, exception.getErrorCode());
        verifyNoInteractions(mapper, passwordEncoder, roleRepository, studentRepository, teacherRepository);
    }

    @Test
<<<<<<< HEAD
=======
    void registerReusesUsernameAndEmailOfRejectedRegistration() {
        RegisterRequest request = new RegisterRequest(
                "retry", "Retry User", "password", "retry@example.com", null);
        User rejected = User.builder().userId(9L).username("retry").email("retry@example.com")
                .status("REJECTED").build();
        User fresh = User.builder().username("retry").email("retry@example.com").build();
        when(repo.findByUsername("retry")).thenReturn(Optional.of(rejected));
        when(repo.findByEmail("retry@example.com")).thenReturn(Optional.of(rejected));
        when(mapper.toUser(request)).thenReturn(fresh);
        when(passwordEncoder.encode("password")).thenReturn("encoded");
        when(repo.save(fresh)).thenReturn(fresh);

        AuthResponse response = authenticationService.register(request);

        assertEquals("PENDING", response.getRole());
        verify(notificationRepository).deleteAllForUser(9L);
        verify(repo, times(1)).delete(rejected);
        verify(repo).save(fresh);
    }

    @Test
    void loginRejectsBannedUser() {
        User user = userWithStudentRole();
        user.setIsBanned(true);
        when(repo.findByUsername("student")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password", "encoded-password")).thenReturn(true);

        ApiException exception = assertThrows(ApiException.class,
                () -> authenticationService.login(new LoginRequest("student", "password")));

        assertEquals(ErrorCode.ACCOUNT_BANNED, exception.getErrorCode());
    }

    @Test
    void loginOfRejectedUserReturnsRejectionReason() {
        User user = userWithStudentRole();
        user.setStatus("REJECTED");
        user.setRejectionReason("Sai họ tên");
        when(repo.findByUsername("student")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password", "encoded-password")).thenReturn(true);

        ApiException exception = assertThrows(ApiException.class,
                () -> authenticationService.login(new LoginRequest("student", "password")));

        assertEquals(ErrorCode.ACCOUNT_REJECTED, exception.getErrorCode());
        assertTrue(exception.getDetail().contains("Sai họ tên"));
    }

    @Test
    void loginTreatsBlankLegacyStatusAsApproved() {
        stubJwtProperties();
        User user = userWithStudentRole();
        user.setStatus("");
        when(repo.findByUsername("student")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password", "encoded-password")).thenReturn(true);

        AuthResponse response = authenticationService.login(new LoginRequest("student", "password"));

        assertNotNull(response.getToken());
    }

    @Test
    void refreshTokenRejectsUserBannedAfterLogin() {
        stubJwtProperties();
        User user = userWithStudentRole();
        when(repo.findByUsername("student")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password", "encoded-password")).thenReturn(true);
        String refreshToken = authenticationService.login(new LoginRequest("student", "password")).getRefreshToken();

        user.setIsBanned(true);
        when(repo.findById(42L)).thenReturn(Optional.of(user));

        ApiException exception = assertThrows(ApiException.class,
                () -> authenticationService.refreshToken(refreshToken));

        assertEquals(ErrorCode.ACCOUNT_BANNED, exception.getErrorCode());
    }

    @Test
>>>>>>> code/unittest
    void loginWithUsernameReturnsTokensAndRole() {
        stubJwtProperties();
        User user = userWithStudentRole();
        when(repo.findByUsername("student")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password", "encoded-password")).thenReturn(true);

        AuthResponse response = authenticationService.login(new LoginRequest("student", "password"));

        assertEquals("student", response.getUsername());
        assertEquals("Student", response.getFullName());
        assertEquals("STUDENT", response.getRole());
        assertNotNull(response.getToken());
        assertNotNull(response.getRefreshToken());
        verify(studentRepository, never()).findByStudentCode(any());
        verify(teacherRepository, never()).findByTeacherCode(any());
    }

    @Test
    void loginRejectsUnknownUsernameOrCode() {
        when(repo.findByUsername("unknown")).thenReturn(Optional.empty());
        when(studentRepository.findByStudentCode("unknown")).thenReturn(Optional.empty());
        when(teacherRepository.findByTeacherCode("unknown")).thenReturn(Optional.empty());

        ApiException exception = assertThrows(ApiException.class,
                () -> authenticationService.login(new LoginRequest("unknown", "password")));

        assertEquals(ErrorCode.USER_NOT_FOUND, exception.getErrorCode());
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void loginRejectsIncorrectPassword() {
        User user = userWithStudentRole();
        when(repo.findByUsername("student")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "encoded-password")).thenReturn(false);

        ApiException exception = assertThrows(ApiException.class,
                () -> authenticationService.login(new LoginRequest("student", "wrong-password")));

        assertEquals(ErrorCode.INVALID_PASSWORD, exception.getErrorCode());
        verify(jwtProperties, never()).getSignerKey();
    }

    private User userWithStudentRole() {
        Role studentRole = Role.builder().name(Roles.STUDENT).build();
        User user = User.builder()
                .userId(42L)
                .username("student")
                .fullName("Student")
                .passwordHash("encoded-password")
                .userRoles(new ArrayList<>())
                .build();
        user.getUserRoles().add(com.example.student_service.entities.UserRole.builder()
                .user(user)
                .role(studentRole)
                .build());
        return user;
    }
}
