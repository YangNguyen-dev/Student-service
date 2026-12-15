package com.example.student_service.bug;

import com.example.student_service.controllers.AvatarController;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@Tag("bug")
class SecurityBugTest {

        @Autowired
        private MockMvc mockMvc;

        @Autowired
        private AvatarController avatarController;

        @Autowired
        private ObjectMapper objectMapper;

        @Test
        @DisplayName("BUG-02: POST /avatar/upload phải yêu cầu đăng nhập (401)")
        void avatarUpload_withoutLogin_shouldBe401() throws Exception {
                MockMultipartFile file = new MockMultipartFile(
                                "file", "a.png", "image/png", new byte[] { (byte) 0x89, 'P', 'N', 'G', 1, 2, 3, 4 });

                mockMvc.perform(multipart("/avatar/upload").file(file))
                                .andExpect(status().isUnauthorized());
        }

        @Test
        @DisplayName("BUG-04a: upload file giả mạo ảnh (magic bytes sai) phải bị từ chối (400)")
        void avatarUpload_fakeImage_shouldBe400() throws Exception {
                MockMultipartFile file = new MockMultipartFile(
                                "file", "shell.png", "image/png", "<?php echo 1; ?>".getBytes());

                MvcResult result = mockMvc.perform(multipart("/avatar/upload").file(file)
                                .with(jwt().jwt(j -> j.subject("1"))))
                                .andReturn();

                if (result.getResponse().getStatus() == 200) {
                        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
                        String avatarUrl = json.path("avatarUrl").asText("");
                        if (avatarUrl.startsWith("/avatar/")) {
                                Path uploaded = Paths.get("uploads/avatars", avatarUrl.substring("/avatar/".length()));
                                Files.deleteIfExists(uploaded);
                        }
                }

                assertThat(result.getResponse().getStatus())
                                .as("File không phải ảnh thật phải trả về 400 Bad Request")
                                .isEqualTo(400);
        }

        @Test
        @DisplayName("BUG-04b: path traversal ở AvatarController.getAvatar phải bị chặn (không được trả 200)")
        void getAvatar_pathTraversal_shouldBeRejected() throws Exception {
                ResponseEntity<Resource> response = avatarController.getAvatar("../../build.gradle");

                assertThat(response.getStatusCode().is4xxClientError())
                                .as("Path traversal phải bị chặn bằng 4xx, không được trả về file hệ thống")
                                .isTrue();
        }

        @Test
        @DisplayName("BUG-06: nhập điểm > 10 phải bị từ chối (400)")
        void enterGrade_scoreAbove10_shouldBe400() throws Exception {
                String body = "[{\"studentId\":11,\"oralScore\":11}]";

                mockMvc.perform(post("/teacher/grades")
                                .param("classId", "1")
                                .with(jwt()
                                                .jwt(j -> j.subject("2"))
                                                .authorities(new SimpleGrantedAuthority("ROLE_TEACHER")))
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(body))
                                .andExpect(status().isBadRequest());
        }
}
