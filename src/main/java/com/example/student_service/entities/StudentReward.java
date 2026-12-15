package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** Khen thưởng của HS (nhiều bản ghi mỗi năm học). */
@Entity
@Table(name = "student_rewards", indexes = @Index(name = "idx_reward_student", columnList = "student_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StudentReward {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "reward_id")
    Long rewardId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    Student student;

    @Column(name = "title", nullable = false, length = 255) String title;
    /** Hình thức: Giấy khen, Bằng khen, Học bổng, Tuyên dương... */
    @Column(name = "reward_form", length = 100) String rewardForm;
    /** Lĩnh vực: Học tập, Thể thao, Văn nghệ, Phong trào... */
    @Column(name = "field", length = 100) String field;
    /** Cấp: Lớp, Trường, Quận/Huyện, Tỉnh/Thành phố, Quốc gia, Quốc tế. */
    @Column(name = "reward_level", length = 50) String level;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "academic_year_id")
    AcademicYear academicYear;

    @Column(name = "award_date") LocalDate awardDate;
    @Column(name = "issued_by", length = 255) String issuedBy;
    @Column(name = "evidence_name", length = 100) String evidenceName;
    @Column(name = "evidence_original_name", length = 255) String evidenceOriginalName;
    @Column(name = "note", length = 1000) String note;

    @Column(name = "created_by") Long createdBy;

    @Column(name = "created_at", nullable = false, updatable = false) LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
