package com.example.student_service.repositories;

import com.example.student_service.entities.AuditLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByEntityTypeAndEntityIdOrderByCreatedAtAsc(String entityType, Long entityId);

    @Query("SELECT a FROM AuditLog a WHERE (:type IS NULL OR a.entityType = :type) ORDER BY a.createdAt DESC")
    List<AuditLog> search(@Param("type") String type, Pageable pageable);
}
