package com.example.student_service.services.common;

import com.example.student_service.entities.AuditLog;
import com.example.student_service.repositories.AuditLogRepository;
import com.example.student_service.repositories.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Ghi và đọc nhật ký thao tác (audit) dùng chung cho các phân hệ. */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuditService {

    AuditLogRepository auditLogRepository;
    UserRepository userRepository;

    /** Ghi nhật ký với người thực hiện lấy từ phiên đăng nhập hiện tại (null nếu do hệ thống). */
    @Transactional
    public void log(String entityType, Long entityId, String action, String detail) {
        log(entityType, entityId, action, AccessService.currentUserId(), detail);
    }

    @Transactional
    public void log(String entityType, Long entityId, String action, Long actorId, String detail) {
        String actorName = actorId == null ? "Hệ thống"
                : userRepository.findById(actorId).map(AccessService::displayName).orElse("#" + actorId);
        auditLogRepository.save(AuditLog.builder()
                .entityType(entityType)
                .entityId(entityId)
                .action(action)
                .actorId(actorId)
                .actorName(actorName)
                .detail(detail)
                .build());
    }

    @Transactional(readOnly = true)
    public List<AuditLog> history(String entityType, Long entityId) {
        return auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtAsc(entityType, entityId);
    }

    @Transactional(readOnly = true)
    public List<AuditLog> recent(String entityType, int limit) {
        return auditLogRepository.search(entityType, PageRequest.of(0, Math.max(1, Math.min(limit, 500))));
    }
}
