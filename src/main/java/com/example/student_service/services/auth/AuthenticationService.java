package com.example.student_service.services.auth;

import com.example.student_service.config.JwtProperties;
import com.example.student_service.dtos.request.ChangePasswordRequest;
import com.example.student_service.dtos.request.LoginRequest;
import com.example.student_service.dtos.request.RegisterRequest;
import com.example.student_service.dtos.response.AuthResponse;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.mapper.UserMapper;
import com.example.student_service.repositories.*;
import com.example.student_service.services.notification.NotificationServiceImp;
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

/**
 * Service xử lý xác thực người dùng:
 * - Đăng ký tài khoản mới
 * - Đăng nhập (hỗ trợ username, mã học sinh, mã giáo viên)
 * - Đổi mật khẩu
 * - Tạo và làm mới JWT token (access + refresh)
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuthenticationService implements AuthenticationServiceImp {
    UserRepository repo;
    UserMapper mapper;
    JwtProperties jwtProperties;
    RoleRepository roleRepository;
    PasswordEncoder passwordEncoder;
    StudentRepository studentRepository;
    TeacherRepository teacherRepository;
    NotificationServiceImp notificationService;
    NotificationRepository notificationRepository;

    /**
     * Đăng ký tài khoản mới (Học sinh hoặc Giáo viên).
     * Tạo user với status=PENDING. Không cấp token, không tạo Student/Teacher
     * cho đến khi admin duyệt.
     * Username/email thuộc một đăng ký đã bị TỪ CHỐI được phép dùng lại: hồ sơ cũ bị xóa
     * và thay bằng đăng ký mới.
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        User sameUsername = repo.findByUsername(request.getUsername()).orElse(null);
        if (sameUsername != null && !isRejected(sameUsername))
            throw new ApiException(ErrorCode.USER_EXISTS);
        User sameEmail = request.getEmail() != null
                ? repo.findByEmail(request.getEmail()).orElse(null) : null;
        if (sameEmail != null && !isRejected(sameEmail))
            throw new ApiException(ErrorCode.EMAIL_EXISTS);

<<<<<<< HEAD
        // Public registration can only create student accounts.
        Roles roleName = Roles.STUDENT;
=======
        // Đăng ký công khai chỉ cho phép STUDENT hoặc TEACHER (ADMIN không bao giờ).
        Roles requested = Roles.STUDENT;
>>>>>>> code/unittest
        if (request.getRole() != null && !request.getRole().isBlank()) {
            try {
                requested = Roles.valueOf(request.getRole().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ApiException(ErrorCode.INVALID_ROLE);
            }
        }
<<<<<<< HEAD
        if (roleName != Roles.STUDENT) {
            throw new ApiException(ErrorCode.INVALID_ROLE);
        }
        final Roles finalRoleName = roleName;

        User user = mapper.toUser(request);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));

        // Tìm hoặc tạo mới Role trong DB
        Role assignedRole = roleRepository.findByName(finalRoleName)
                .orElseGet(() -> roleRepository.save(
                        Role.builder().name(finalRoleName).build()
                ));
=======
        if (requested != Roles.STUDENT && requested != Roles.TEACHER) {
            throw new ApiException(ErrorCode.INVALID_ROLE);
        }

        // Giải phóng username/email của đăng ký bị từ chối trước đó
        if (sameUsername != null) removeRejectedRegistration(sameUsername);
        if (sameEmail != null && sameEmail != sameUsername) removeRejectedRegistration(sameEmail);
>>>>>>> code/unittest

        User user = mapper.toUser(request);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setStatus("PENDING");
        user.setRequestedRole(requested.name());
        user.setIsBanned(false);
        // Chưa gán role, chưa tạo Student/Teacher — admin sẽ làm khi duyệt
        user.setUserRoles(new ArrayList<>());

        User savedUser = repo.save(user);

        // Không cấp token khi đang chờ duyệt — client cần hiển thị thông báo
        return AuthResponse.builder()
                .username(savedUser.getUsername())
                .fullName(savedUser.getFullName())
                .role("PENDING")
                .build();
    }

    /**
     * Đăng nhập.
     * Hỗ trợ đăng nhập bằng: username, mã học sinh (STUxxx), mã giáo viên (TCHxxx).
     */
    public AuthResponse login(LoginRequest request) {
        String identifier = request.getUsername();

        // Tìm user theo username
        User user = repo.findByUsername(identifier).orElse(null);

        // Không tìm thấy → thử theo mã học sinh
        if (user == null) {
            user = studentRepository.findByStudentCode(identifier)
                    .map(Student::getUser).orElse(null);
        }

        // Vẫn không tìm thấy → thử theo mã giáo viên
        if (user == null) {
            user = teacherRepository.findByTeacherCode(identifier)
                    .map(Teacher::getUser).orElse(null);
        }

        if (user == null) {
            throw new ApiException(ErrorCode.USER_NOT_FOUND);
        }

        // Xác thực mật khẩu
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash()))
            throw new ApiException(ErrorCode.INVALID_PASSWORD);

        // Chặn tài khoản bị khóa / chưa được duyệt
        assertCanSignIn(user);

        // Tạo cặp token
        String token = generateToken(user);
        String refreshTk = generateRefreshToken(user);

        String role = user.getUserRoles().stream()
                .findFirst()
                .map(ur -> ur.getRole().getName().name())
                .orElse(null);

        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshTk)
                .username(user.getUsername())
                .fullName(user.getFullName())
                .role(role)
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    /**
     * Tạo Access Token (JWT).
     * Thời hạn: theo cấu hình accessTokenExpirationMs (phút).
     * Chứa: userId, username, role, type=access.
     */
    private String generateToken(User user) {
        String role = user.getUserRoles().stream()
                .findFirst()
                .map(ur -> ur.getRole().getName().name())
                .orElse("GUEST");

        JWTClaimsSet claimsSet = new JWTClaimsSet.Builder()
                .subject(String.valueOf(user.getUserId()))
                .issuer("yangd")
                .issueTime(new Date())
                .expirationTime(new Date(
                        Instant.now().plus(jwtProperties.getAccessTokenExpirationMs(), ChronoUnit.MINUTES).toEpochMilli()
                ))
                .claim("id", user.getUserId())
                .claim("username", user.getUsername())
                .claim("role", role)
                .claim("type", "access")
                .build();

        return signJwt(claimsSet);
    }

    /**
     * Tạo Refresh Token (JWT).
     * Thời hạn: theo cấu hình refreshTokenExpirationMs (giờ).
     * Chỉ chứa: userId, type=refresh. Không chứa role/username.
     */
    private String generateRefreshToken(User user) {
        JWTClaimsSet claimsSet = new JWTClaimsSet.Builder()
                .subject(String.valueOf(user.getUserId()))
                .issuer("yangd")
                .issueTime(new Date())
                .expirationTime(new Date(
                        Instant.now().plus(jwtProperties.getRefreshTokenExpirationMs(), ChronoUnit.HOURS).toEpochMilli()
                ))
                .claim("type", "refresh")
                .build();

        return signJwt(claimsSet);
    }

    /**
     * Ký JWT bằng thuật toán HS512 với secret key.
     */
    private String signJwt(JWTClaimsSet claimsSet) {
        try {
            JWSObject jwsObject = new JWSObject(
                    new JWSHeader(JWSAlgorithm.HS512),
                    new Payload(claimsSet.toJSONObject())
            );
            jwsObject.sign(new MACSigner(jwtProperties.getSignerKey().getBytes()));
            return jwsObject.serialize();
        } catch (JOSEException e) {
            log.error("Không thể tạo JWT token", e);
            throw new RuntimeException(e);
        }
    }

    /**
     * Làm mới token bằng refresh token.
     * Xác thực refresh token → tạo cặp access + refresh token mới.
     */
    public AuthResponse refreshToken(String refreshTokenStr) {
        try {
            // Phân tích và xác thực chữ ký
            JWSObject jwsObject = JWSObject.parse(refreshTokenStr);
            if (!jwsObject.verify(new MACVerifier(jwtProperties.getSignerKey().getBytes()))) {
                throw new ApiException(ErrorCode.INVALID_PASSWORD);
            }

            JWTClaimsSet claims = JWTClaimsSet.parse(jwsObject.getPayload().toJSONObject());

            // Kiểm tra hết hạn
            if (claims.getExpirationTime().before(new Date())) {
                throw new ApiException(ErrorCode.INVALID_PASSWORD);
            }

            // Kiểm tra loại token phải là "refresh"
            String type = (String) claims.getClaim("type");
            if (!"refresh".equals(type)) {
                throw new ApiException(ErrorCode.INVALID_PASSWORD);
            }

            // Tìm user và tạo token mới
            Long userId = Long.parseLong(claims.getSubject());
            User user = repo.findById(userId)
                    .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));

            // Tài khoản bị khóa sau khi đăng nhập không được cấp token mới
            assertCanSignIn(user);

            String role = user.getUserRoles().stream()
                    .findFirst()
                    .map(ur -> ur.getRole().getName().name())
                    .orElse(null);

            return AuthResponse.builder()
                    .token(generateToken(user))
                    .refreshToken(generateRefreshToken(user))
                    .username(user.getUsername())
                    .fullName(user.getFullName())
                    .role(role)
                    .avatarUrl(user.getAvatarUrl())
                    .build();

        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.error("Lỗi khi làm mới token", e);
            throw new ApiException(ErrorCode.INVALID_PASSWORD);
        }
    }

    /**
     * Kiểm tra tài khoản được phép đăng nhập / làm mới token:
     * không bị khóa và đã được duyệt. Đăng ký bị từ chối trả kèm lý do.
     */
    private void assertCanSignIn(User user) {
        if (Boolean.TRUE.equals(user.getIsBanned())) {
            throw new ApiException(ErrorCode.ACCOUNT_BANNED);
        }
        if (user.isApproved()) return;
        if (isRejected(user)) {
            String reason = user.getRejectionReason();
            String detail = reason != null && !reason.isBlank()
                    ? "Đăng ký của bạn đã bị từ chối. Lý do: " + reason.trim() + ". Bạn có thể đăng ký lại với thông tin đã sửa."
                    : "Đăng ký của bạn đã bị từ chối. Bạn có thể đăng ký lại với thông tin đã sửa.";
            throw new ApiException(ErrorCode.ACCOUNT_REJECTED, detail);
        }
        throw new ApiException(ErrorCode.ACCOUNT_PENDING);
    }

    private static boolean isRejected(User user) {
        return "REJECTED".equals(user.getStatus());
    }

    /** Xóa hồ sơ đăng ký bị từ chối (chưa có Student/Teacher) cùng thông báo của nó. */
    private void removeRejectedRegistration(User rejected) {
        notificationRepository.deleteAllForUser(rejected.getUserId());
        repo.delete(rejected);
        repo.flush();
    }

    /**
     * Đổi mật khẩu cho người dùng đã đăng nhập.
     */
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = repo.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));

        // Xác thực mật khẩu hiện tại
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new ApiException(ErrorCode.INVALID_PASSWORD);
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        repo.save(user);
    }
}
