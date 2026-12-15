package com.example.student_service.dtos.common;

import com.example.student_service.entities.AuditLog;

import java.time.LocalDateTime;

/** Một dòng nhật ký thao tác trả về cho giao diện. */
public record AuditDto(Long id, String entityType, Long entityId, String action, String actorName, String detail,
                       LocalDateTime createdAt) {
    public static AuditDto of(AuditLog a) {
        return new AuditDto(a.getAuditId(), a.getEntityType(), a.getEntityId(), a.getAction(), a.getActorName(),
                a.getDetail(), a.getCreatedAt());
    }
}
