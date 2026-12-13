package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Kỷ luật của HS. Chỉ lưu vụ việc đã xác minh; HS không được sửa/xóa; chỉ Admin và GVCN xem.
 * Mọi chỉnh sửa ghi nhật ký. Không dùng số lần vi phạm để tự xếp loại học lực/hạnh kiểm.
 */
@Entity
@Table(name = "student_disciplines", indexes = @Index(name = "idx_discipline_student", columnList = "student_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StudentDiscipline {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "discipline_id")
    Long disciplineId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    Student student;

    @Column(name = "content", nullable = false, length = 1000) String content;
    @Column(name = "violation_date", nullable = false) LocalDate violationDate;
    /** Lĩnh vực vi phạm: Nề nếp, Học tập, Ứng xử, An toàn... */
    @Column(name = "field", length = 100) String field;
    /** Hình thức xử lý: Khiển trách, Cảnh cáo, Đình chỉ học có thời hạn... */
    @Column(name = "action_taken", nullable = false, length = 255) String actionTaken;
    /** Cấp xử lý: Lớp, Trường, Sở... */
    @Column(name = "decision_level", length = 50) String decisionLevel;
    @Column(name = "recorded_by", length = 255) String recordedBy;
    @Column(name = "decided_by", length = 255) String decidedBy;
    @Column(name = "decision_date") LocalDate decisionDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "academic_year_id")
    AcademicYear academicYear;

    @Column(name = "evidence_name", length = 100) String evidenceName;
    @Column(name = "evidence_original_name", length = 255) String evidenceOriginalName;
    @Column(name = "note", length = 1000) String note;

    @Column(name = "created_by") Long createdBy;
    @Column(name = "created_at", nullable = false, updatable = false) LocalDateTime createdAt;
    @Column(name = "updated_at") LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
