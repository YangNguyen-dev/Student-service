package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "users")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    Long userId;

    @Column(name = "username", nullable = false, unique = true, length = 150)
    String username;

    @Column(name = "email", nullable = false, unique = true, length = 150)
    String email;

    @Column(name = "full_name", length = 255)
    String fullName;

    @Column(name = "avatar_url", length = 500)
    String avatarUrl;

    @Column(name = "password_hash", nullable = false)
    String passwordHash;

    /*
     * columnDefinition có DEFAULT để khi Hibernate (ddl-auto=update) tự thêm cột vào bảng đã có dữ liệu,
     * các user cũ nhận giá trị hợp lệ (không bị khóa, đã duyệt) thay vì chuỗi rỗng / 0 ngầm định.
     */
    @Column(name = "is_banned", nullable = false, columnDefinition = "boolean not null default false")
    @Builder.Default
    Boolean isBanned = false;

    /** PENDING / APPROVED / REJECTED. Tài khoản chỉ đăng nhập được khi APPROVED. */
    @Column(name = "status", length = 20, nullable = false,
            columnDefinition = "varchar(20) not null default 'APPROVED'")
    @Builder.Default
    String status = "APPROVED";

    /** Vai trò mà người dùng mong muốn khi đăng ký. Chỉ dùng khi status=PENDING. */
    @Column(name = "requested_role", length = 20)
    String requestedRole;

    /** Lý do admin từ chối đăng ký — trả về khi người dùng đăng nhập để họ biết cần sửa gì. */
    @Column(name = "rejection_reason", length = 500)
    String rejectionReason;

    /** Trạng thái rỗng/null (dữ liệu cũ) được coi như đã duyệt. */
    public boolean isApproved() {
        return status == null || status.isBlank() || "APPROVED".equals(status);
    }

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    List<UserRole> userRoles = new ArrayList<>();
}