package com.example.student_service.bug;

import com.example.student_service.entities.User;
import com.example.student_service.repositories.UserRepository;
import com.example.student_service.services.auth.AuthenticationService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@Tag("bug")
class TestRefreshToken {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    AuthenticationService authService;

    @Autowired
    UserRepository userRepository;

    @Test
    @DisplayName("BUG-03: Refresh token không được phép truy cập endpoint được bảo vệ (401)")
    void refreshToken_shouldNotAccessProtectedEndpoint() throws Exception {
        User user = userRepository.findByUsername("admin").orElseThrow();
        String refresh = ReflectionTestUtils.invokeMethod(authService, "generateRefreshToken", user);

        mockMvc.perform(get("/notifications")
                        .header("Authorization", "Bearer " + refresh))
                .andExpect(status().isUnauthorized());
    }
}
