package com.example.student_service.services.auth;

import com.example.student_service.config.JwtProperties;
import com.example.student_service.dtos.request.LoginRequest;
import com.example.student_service.dtos.request.RegisterRequest;
import com.example.student_service.dtos.response.AuthResponse;
import com.example.student_service.entities.Role;
import com.example.student_service.entities.User;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.mapper.UserMapper;
import com.example.student_service.repositories.RoleRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.TeacherRepository;
import com.example.student_service.repositories.UserRepository;
import com.example.student_service.repositories.NotificationRepository;
import com.example.student_service.services.notification.NotificationServiceImp;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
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
    @Mock NotificationServiceImp notificationService;
    @Mock NotificationRepository notificationRepository;

    @InjectMocks AuthenticationService authenticationService;

    private void stubJwtProperties() {
        when(jwtProperties.getSignerKey()).thenReturn("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
        when(jwtProperties.getAccessTokenExpirationMs()).thenReturn(60L);
        when(jwtProperties.getRefreshTokenExpirationMs()).thenReturn(1L);
    }

    /** Đăng ký mới → user PENDING, không token, chưa tạo Student/Teacher (đợi admin duyệt). */
    private User stubNewRegistration(RegisterRequest request) {
        User user = User.builder()
                .username(request.getUsername())
                .fullName(request.getFullName())
                .email(request.getEmail())
                .build();
        when(repo.findByUsername(request.getUsername())).thenReturn(Optional.empty());
        when(repo.findByEmail(request.getEmail())).thenReturn(Optional.empty());
        when(mapper.toUser(request)).thenReturn(user);
        when(passwordEncoder.encode(request.getPassword())).thenReturn("encoded-password");
        when(repo.save(user)).thenAnswer(invocation -> {
            user.setUserId(42L);
            return user;
        });
        return user;
    }

    @Test
    void registerCreatesPendingStudentWithoutTokens() {
        RegisterRequest request = new RegisterRequest(
                "new-student", "New Student", "plain-password", "student@example.com", null);
        User user = stubNewRegistration(request);

        AuthResponse response = authenticationService.register(request);

        assertEquals("new-student", response.getUsername());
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
    }

    @Test
    void registerRejectsExistingUsername() {
        RegisterRequest request = new RegisterRequest(
                "existing", "Existing User", "password", "existing@example.com", null);
        when(repo.findByUsername(request.getUsername()))
                .thenReturn(Optional.of(User.builder().userId(1L).status("APPROVED").build()));

        ApiException exception = assertThrows(
                ApiException.class, () -> authenticationService.register(request));

        assertEquals(ErrorCode.USER_EXISTS, exception.getErrorCode());
        verifyNoInteractions(mapper, passwordEncoder, roleRepository, studentRepository, teacherRepository);
    }

    @Test
    void registerRejectsAdminRole() {
        RegisterRequest request = new RegisterRequest(
                "attacker", "Attacker", "password", "attacker@example.com", Roles.ADMIN.name());
        when(repo.findByUsername(request.getUsername())).thenReturn(Optional.empty());
        when(repo.findByEmail(request.getEmail())).thenReturn(Optional.empty());

        ApiException exception = assertThrows(
                ApiException.class, () -> authenticationService.register(request));

        assertEquals(ErrorCode.INVALID_ROLE, exception.getErrorCode());
        verifyNoInteractions(mapper, passwordEncoder, roleRepository, studentRepository, teacherRepository);
    }

    @Test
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
