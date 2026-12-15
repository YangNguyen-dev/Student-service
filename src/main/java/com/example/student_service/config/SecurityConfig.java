package com.example.student_service.config;

import com.example.student_service.repositories.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import javax.crypto.spec.SecretKeySpec;
import java.util.List;

/**
 * Cấu hình bảo mật Spring Security.
 * - CORS: cho phép frontend (localhost:3000, 5173, 5174)
 * - JWT: xác thực bằng token HS512
 * - Phân quyền: STUDENT, TEACHER, ADMIN
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtProperties jwtProperties;
    private final UserRepository userRepository;

    /**
     * Chuỗi lọc bảo mật chính.
     * Xác định endpoint nào công khai, endpoint nào cần quyền.
     */
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) throws Exception {
        httpSecurity
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> auth
                        // Endpoint công khai (không cần token)
                        .requestMatchers("/register", "/login", "/refresh-token").permitAll()
                        .requestMatchers("/avatar/**").permitAll()
                        // Endpoint yêu cầu đăng nhập
                        .requestMatchers("/change-password").authenticated()
                        .requestMatchers("/avatar/upload").authenticated()
                        // Mọi role đã đăng nhập đều được xem thông báo của mình
                        .requestMatchers("/notifications/**").authenticated()
                        // Hạnh kiểm: GVCN set + HS xem (service tự kiểm tra role)
                        .requestMatchers("/conducts/teacher/**").hasRole("TEACHER")
                        .requestMatchers("/conducts/student/**").hasRole("STUDENT")
                        // Phân quyền theo vai trò
                        // Khung giờ tiết học: mọi người dùng đăng nhập (HS xem giờ tiết trên trang chủ)
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/rooms/periods").authenticated()
                        .requestMatchers("/rooms/**").hasAnyRole("TEACHER", "ADMIN")
                        .requestMatchers("/announcements/**", "/reminders/**").hasAnyRole("TEACHER", "ADMIN")
                        .requestMatchers("/leave-requests/**", "/profiles/**").authenticated()
                        .requestMatchers("/students/**").hasRole("STUDENT")
                        .requestMatchers("/teacher/**").hasRole("TEACHER")
                        .requestMatchers("/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2 ->
                        oauth2.jwt(jwtConfigurer -> jwtConfigurer
                                .decoder(jwtDecoder())
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                );

        return httpSecurity.build();
    }

    /** Cấu hình CORS cho phép frontend truy cập API */
    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(
                "http://localhost:3000",
                "http://localhost:5173",
                "http://localhost:5174"
        ));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    /**
     * Giải mã JWT bằng thuật toán HS512 với secret key.
     * Ngoài kiểm tra mặc định (hạn token), mỗi access token còn được đối chiếu với DB:
     * tài khoản bị khóa / không còn tồn tại / không còn APPROVED → token bị từ chối ngay (401),
     * không phải đợi token hết hạn.
     */
    @Bean
    JwtDecoder jwtDecoder() {
        SecretKeySpec secretKeySpec = new SecretKeySpec(
                jwtProperties.getSignerKey().getBytes(), "HS512"
        );
        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(secretKeySpec)
                .macAlgorithm(MacAlgorithm.HS512)
                .build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(), activeAccountValidator()));
        return decoder;
    }

    private OAuth2TokenValidator<Jwt> activeAccountValidator() {
        OAuth2Error inactive = new OAuth2Error("invalid_token", "Tài khoản đã bị khóa hoặc không còn hiệu lực", null);
        return jwt -> {
            Long userId;
            try {
                userId = Long.valueOf(jwt.getSubject());
            } catch (NumberFormatException | NullPointerException e) {
                return OAuth2TokenValidatorResult.failure(inactive);
            }
            boolean active = userRepository.findById(userId)
                    .map(u -> !Boolean.TRUE.equals(u.getIsBanned()) && u.isApproved())
                    .orElse(false);
            return active ? OAuth2TokenValidatorResult.success() : OAuth2TokenValidatorResult.failure(inactive);
        };
    }

    /**
     * Chuyển đổi claim "role" trong JWT thành Spring Security Authority.
     * Thêm prefix "ROLE_" để tương thích với hasRole().
     */
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter converter = new JwtGrantedAuthoritiesConverter();
        converter.setAuthorityPrefix("ROLE_");
        converter.setAuthoritiesClaimName("role");

        JwtAuthenticationConverter jwtConverter = new JwtAuthenticationConverter();
        jwtConverter.setJwtGrantedAuthoritiesConverter(converter);
        return jwtConverter;
    }

    /** Mã hóa mật khẩu bằng BCrypt (strength = 10) */
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }
}
