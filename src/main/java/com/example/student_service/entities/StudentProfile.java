package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Hồ sơ HS THPT (1–1 với học sinh): lý lịch, tuyển sinh, liên lạc, hoàn cảnh gia đình, trạng thái xác minh.
 * Hoàn cảnh gia đình là dữ liệu hạn chế: chỉ Admin, GVCN và chính HS được xem.
 */
@Entity
@Table(name = "student_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StudentProfile {

    public enum VerificationStatus { DRAFT, NEED_UPDATE, VERIFIED }

    @Id
    @Column(name = "student_id")
    Long studentId;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "student_id")
    Student student;

    // ===== Lý lịch =====
    @Column(name = "ethnicity", length = 50) String ethnicity;
    @Column(name = "nationality", length = 50) String nationality;
    @Column(name = "religion", length = 50) String religion;
    @Column(name = "place_of_birth", length = 255) String placeOfBirth;
    @Column(name = "hometown", length = 255) String hometown;
    @Column(name = "citizen_id", length = 20) String citizenId;
    @Column(name = "citizen_id_issued_date") LocalDate citizenIdIssuedDate;
    @Column(name = "citizen_id_issued_place", length = 255) String citizenIdIssuedPlace;
    @Column(name = "permanent_address", length = 500) String permanentAddress;
    @Column(name = "current_address", length = 500) String currentAddress;
    @Column(name = "union_join_date") LocalDate unionJoinDate;
    @Column(name = "class_position", length = 100) String classPosition;

    // ===== Tuyển sinh =====
    @Column(name = "admission_year") Integer admissionYear;
    @Column(name = "admission_grade") Integer admissionGrade;
    @Column(name = "admission_method", length = 100) String admissionMethod;
    @Column(name = "admission_preference", length = 50) String admissionPreference;
    @Column(name = "admission_score") Double admissionScore;
    /** Điểm thành phần linh hoạt theo từng năm tuyển sinh, VD "Toán: 8.5; Văn: 7.0; Anh: 9.0". */
    @Column(name = "admission_score_detail", length = 500) String admissionScoreDetail;
    @Column(name = "priority_score") Double priorityScore;
    @Column(name = "junior_high_school", length = 255) String juniorHighSchool;
    @Column(name = "junior_high_graduation_year") Integer juniorHighGraduationYear;
    @Column(name = "enrollment_date") LocalDate enrollmentDate;
    /** Đang học / Chuyển đến / Bảo lưu / Chuyển đi / Thôi học. */
    @Column(name = "enrollment_status", length = 50) String enrollmentStatus;

    // ===== Liên lạc =====
    @Column(name = "phone", length = 20) String phone;
    @Column(name = "school_email", length = 150) String schoolEmail;
    @Column(name = "personal_email", length = 150) String personalEmail;
    @Column(name = "emergency_contact_name", length = 255) String emergencyContactName;
    @Column(name = "emergency_contact_relation", length = 50) String emergencyContactRelation;
    @Column(name = "emergency_contact_phone", length = 20) String emergencyContactPhone;

    // ===== Hoàn cảnh gia đình (hạn chế) =====
    @Column(name = "household_size") Integer householdSize;
    @Column(name = "siblings_count") Integer siblingsCount;
    /** Bình thường / Cận nghèo / Hộ nghèo / Khó khăn đặc biệt. */
    @Column(name = "circumstance_level", length = 50) String circumstanceLevel;
    /** Diện chính sách: con thương binh, dân tộc thiểu số vùng khó khăn... */
    @Column(name = "policy_category", length = 255) String policyCategory;
    @Column(name = "circumstance_note", length = 1000) String circumstanceNote;

    // ===== Xác minh =====
    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 20)
    @Builder.Default
    VerificationStatus verificationStatus = VerificationStatus.DRAFT;

    @Column(name = "verification_note", length = 1000) String verificationNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "verified_by")
    User verifiedBy;

    @Column(name = "verified_at") LocalDateTime verifiedAt;

    @Column(name = "updated_at") LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = LocalDateTime.now();
    }
}
