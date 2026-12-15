package com.example.student_service.dtos.profile;

import com.example.student_service.entities.StudentGuardian;
import com.example.student_service.entities.StudentProfile;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** DTO hồ sơ HS THPT. */
public final class ProfileDtos {

    private ProfileDtos() {
    }

    /**
     * Các trường hồ sơ (cùng tên với entity StudentProfile để sao chép theo nhóm quyền).
     * Dùng cho cả request (PUT) và response; nhóm không được phép xem trả về null.
     */
    @Data
    public static class ProfileData {
        // Lý lịch
        String ethnicity;
        String nationality;
        String religion;
        String placeOfBirth;
        String hometown;
        String citizenId;
        LocalDate citizenIdIssuedDate;
        String citizenIdIssuedPlace;
        String permanentAddress;
        String currentAddress;
        LocalDate unionJoinDate;
        String classPosition;
        // Tuyển sinh
        Integer admissionYear;
        Integer admissionGrade;
        String admissionMethod;
        String admissionPreference;
        Double admissionScore;
        String admissionScoreDetail;
        Double priorityScore;
        String juniorHighSchool;
        Integer juniorHighGraduationYear;
        LocalDate enrollmentDate;
        String enrollmentStatus;
        // Liên lạc
        String phone;
        String schoolEmail;
        String personalEmail;
        String emergencyContactName;
        String emergencyContactRelation;
        String emergencyContactPhone;
        // Hoàn cảnh (hạn chế)
        Integer householdSize;
        Integer siblingsCount;
        String circumstanceLevel;
        String policyCategory;
        String circumstanceNote;
    }

    public record Permissions(String viewerKind, boolean canEditAll, boolean canEditContact,
                              boolean canViewCircumstances, boolean canViewDiscipline, boolean canManageRewards,
                              boolean canManageDiscipline, boolean canVerify) {
    }

    public record GuardianDto(Long guardianId, StudentGuardian.Relationship relationship, String fullName,
                              Integer birthYear, String occupation, String workplace, String phone, String email,
                              String address, Boolean primaryContact) {
    }

    public record RewardForm(String title, String rewardForm, String field, String level, Long academicYearId,
                             LocalDate awardDate, String issuedBy, String note, Boolean removeEvidence) {
    }

    public record RewardDto(Long rewardId, String title, String rewardForm, String field, String level,
                            Long academicYearId, String academicYearName, LocalDate awardDate, String issuedBy,
                            String evidenceName, String note, LocalDateTime createdAt) {
    }

    /** confirmedVerified phải = true khi tạo (chỉ lưu vụ việc đã xác minh); changeReason bắt buộc khi sửa. */
    public record DisciplineForm(String content, LocalDate violationDate, String field, String actionTaken,
                                 String decisionLevel, String recordedBy, String decidedBy, LocalDate decisionDate,
                                 Long academicYearId, String note, Boolean confirmedVerified, String changeReason,
                                 Boolean removeEvidence) {
    }

    public record DisciplineDto(Long disciplineId, String content, LocalDate violationDate, String field,
                                String actionTaken, String decisionLevel, String recordedBy, String decidedBy,
                                LocalDate decisionDate, Long academicYearId, String academicYearName,
                                String evidenceName, String note, LocalDateTime createdAt, LocalDateTime updatedAt) {
    }

    public record StatusForm(StudentProfile.VerificationStatus status, String note) {
    }

    public record ReasonForm(String reason) {
    }

    public record ProfileView(Long studentId, String studentCode, String fullName, String email, String avatarUrl,
                              LocalDate dateOfBirth, String gender, Long classId, String className, Integer gradeLevel,
                              String homeroomTeacherName, ProfileData profile,
                              StudentProfile.VerificationStatus verificationStatus, String verificationNote,
                              String verifiedByName, LocalDateTime verifiedAt, LocalDateTime updatedAt,
                              List<GuardianDto> guardians, List<RewardDto> rewards, List<DisciplineDto> disciplines,
                              Permissions permissions) {
    }
}
