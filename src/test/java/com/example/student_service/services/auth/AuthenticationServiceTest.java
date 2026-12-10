package com.example.student_service.services.auth;

import com.example.student_service.config.JwtProperties;
import com.example.student_service.dtos.request.LoginRequest;
import com.example.student_service.dtos.request.RegisterRequest;
import com.example.student_service.dtos.response.AuthResponse;
import com.example.student_service.entities.Role;
import com.example.student_service.entities.Student;
import com.example.student_service.entities.User;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.mapper.UserMapper;
import com.example.student_service.repositories.RoleRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.TeacherRepository;
import com.example.student_service.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

    @InjectMocks AuthenticationService authenticationService;

    private void stubJwtProperties() {
        when(jwtProperties.getSignerKey()).thenReturn("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
        when(jwtProperties.getAccessTokenExpirationMs()).thenReturn(60L);
        when(jwtProperties.getRefreshTokenExpirationMs()).thenReturn(1L);
    }

    @Test
    void registerCreatesStudentAndReturnsTokens() {
        stubJwtProperties();
        RegisterRequest request = new RegisterRequest(
                "new-student", "New Student", "plain-password", "student@example.com", null);
        User user = User.builder()
                .username(request.getUsername())
                .fullName(request.getFullName())
                .email(request.getEmail())
                .build();
        Role studentRole = Role.builder().name(Roles.STUDENT).build();

        when(repo.existsByUsername(request.getUsername())).thenReturn(false);
        when(mapper.toUser(request)).thenReturn(user);
        when(passwordEncoder.encode(request.getPassword())).thenReturn("encoded-password");
        when(roleRepository.findByName(Roles.STUDENT)).thenReturn(Optional.of(studentRole));
        when(repo.save(user)).thenAnswer(invocation -> {
            user.setUserId(42L);
            return user;
        });

        AuthResponse response = authenticationService.register(request);

        assertEquals("new-student", response.getUsername());
        assertEquals("New Student", response.getFullName());
        assertEquals("STUDENT", response.getRole());
        assertNotNull(response.getToken());
        assertNotNull(response.getRefreshToken());
        assertEquals("encoded-password", user.getPasswordHash());
        assertEquals(1, user.getUserRoles().size());

        verify(studentRepository).save(any(Student.class));
        verify(teacherRepository, never()).save(any());
        verify(repo).save(user);
    }

    @Test
    void registerRejectsExistingUsername() {
        RegisterRequest request = new RegisterRequest(
                "existing", "Existing User", "password", "existing@example.com", null);
        when(repo.existsByUsername(request.getUsername())).thenReturn(true);

        ApiException exception = assertThrows(
                ApiException.class, () -> authenticationService.register(request));

        assertEquals(ErrorCode.USER_EXISTS, exception.getErrorCode());
        verifyNoInteractions(mapper, passwordEncoder, roleRepository, studentRepository, teacherRepository);
    }

    @Test
    void registerRejectsAdminRole() {
        RegisterRequest request = new RegisterRequest(
                "attacker", "Attacker", "password", "attacker@example.com", Roles.ADMIN.name());
        when(repo.existsByUsername(request.getUsername())).thenReturn(false);

        ApiException exception = assertThrows(
                ApiException.class, () -> authenticationService.register(request));

        assertEquals(ErrorCode.INVALID_ROLE, exception.getErrorCode());
        verifyNoInteractions(mapper, passwordEncoder, roleRepository, studentRepository, teacherRepository);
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
