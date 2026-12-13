package com.example.student_service.repositories;

import com.example.student_service.entities.User;
import com.example.student_service.enums.Roles;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    User findUserByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    java.util.List<User> findByStatus(String status);

    /** Người dùng đang hoạt động có vai trò cho trước (để gửi thông báo theo vai trò). */
    @Query("SELECT DISTINCT u FROM User u JOIN u.userRoles ur WHERE ur.role.name = :role " +
           "AND (u.isBanned IS NULL OR u.isBanned = false) AND (u.status IS NULL OR u.status = 'APPROVED')")
    java.util.List<User> findActiveByRole(@Param("role") Roles role);
}
