package com.example.student_service.controllers;

import com.example.student_service.dtos.common.AuditDto;
import com.example.student_service.dtos.profile.ProfileDtos.*;
import com.example.student_service.services.profile.StudentProfileService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Hồ sơ HS THPT. Mọi URL yêu cầu đăng nhập; quyền theo từng HS kiểm tra trong StudentProfileService
 * (Admin, GVCN, GV dạy lớp, chính HS).
 */
@RestController
@RequestMapping("/profiles")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StudentProfileController {

    StudentProfileService profileService;

    private static Long userId(Authentication auth) {
        return Long.parseLong(auth.getName());
    }

    /** Danh sách năm học (id, tên) cho form khen thưởng / kỷ luật. */
    @GetMapping("/academic-years")
    public List<java.util.Map<String, Object>> academicYears() {
        return profileService.academicYearOptions();
    }

    // ===== Học sinh tự xem/sửa =====

    @GetMapping("/me")
    public ProfileView me(Authentication auth) {
        return profileService.myProfile(userId(auth));
    }

    @PutMapping("/me")
    public ProfileView updateMe(Authentication auth, @RequestBody ProfileData data) {
        return profileService.updateMine(userId(auth), data);
    }

    // ===== Theo học sinh =====

    @GetMapping("/students/{studentId}")
    public ProfileView view(Authentication auth, @PathVariable Long studentId) {
        return profileService.view(userId(auth), studentId);
    }

    @PutMapping("/students/{studentId}")
    public ProfileView update(Authentication auth, @PathVariable Long studentId, @RequestBody ProfileData data) {
        return profileService.update(userId(auth), studentId, data);
    }

    @PutMapping("/students/{studentId}/status")
    public ProfileView setStatus(Authentication auth, @PathVariable Long studentId, @RequestBody StatusForm form) {
        return profileService.setStatus(userId(auth), studentId, form);
    }

    @GetMapping("/students/{studentId}/history")
    public List<AuditDto> history(Authentication auth, @PathVariable Long studentId) {
        return profileService.profileHistory(userId(auth), studentId).stream().map(AuditDto::of).toList();
    }

    // ----- Cha mẹ / người giám hộ -----

    @PostMapping("/students/{studentId}/guardians")
    public GuardianDto addGuardian(Authentication auth, @PathVariable Long studentId, @RequestBody GuardianDto form) {
        return profileService.saveGuardian(userId(auth), studentId, null, form);
    }

    @PutMapping("/students/{studentId}/guardians/{guardianId}")
    public GuardianDto updateGuardian(Authentication auth, @PathVariable Long studentId, @PathVariable Long guardianId,
                                      @RequestBody GuardianDto form) {
        return profileService.saveGuardian(userId(auth), studentId, guardianId, form);
    }

    @DeleteMapping("/students/{studentId}/guardians/{guardianId}")
    public void deleteGuardian(Authentication auth, @PathVariable Long studentId, @PathVariable Long guardianId) {
        profileService.deleteGuardian(userId(auth), studentId, guardianId);
    }

    // ----- Khen thưởng -----

    @PostMapping(value = "/students/{studentId}/rewards", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public RewardDto addReward(Authentication auth, @PathVariable Long studentId, @RequestPart("data") RewardForm data,
                               @RequestPart(value = "file", required = false) MultipartFile file) {
        return profileService.saveReward(userId(auth), studentId, null, data, file);
    }

    @PutMapping(value = "/students/{studentId}/rewards/{rewardId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public RewardDto updateReward(Authentication auth, @PathVariable Long studentId, @PathVariable Long rewardId,
                                  @RequestPart("data") RewardForm data,
                                  @RequestPart(value = "file", required = false) MultipartFile file) {
        return profileService.saveReward(userId(auth), studentId, rewardId, data, file);
    }

    @DeleteMapping("/students/{studentId}/rewards/{rewardId}")
    public void deleteReward(Authentication auth, @PathVariable Long studentId, @PathVariable Long rewardId) {
        profileService.deleteReward(userId(auth), studentId, rewardId);
    }

    @GetMapping("/students/{studentId}/rewards/{rewardId}/evidence")
    public ResponseEntity<Resource> rewardEvidence(Authentication auth, @PathVariable Long studentId, @PathVariable Long rewardId) {
        return profileService.rewardEvidence(userId(auth), studentId, rewardId);
    }

    // ----- Kỷ luật -----

    @PostMapping(value = "/students/{studentId}/disciplines", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DisciplineDto addDiscipline(Authentication auth, @PathVariable Long studentId,
                                       @RequestPart("data") DisciplineForm data,
                                       @RequestPart(value = "file", required = false) MultipartFile file) {
        return profileService.saveDiscipline(userId(auth), studentId, null, data, file);
    }

    @PutMapping(value = "/students/{studentId}/disciplines/{disciplineId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DisciplineDto updateDiscipline(Authentication auth, @PathVariable Long studentId, @PathVariable Long disciplineId,
                                          @RequestPart("data") DisciplineForm data,
                                          @RequestPart(value = "file", required = false) MultipartFile file) {
        return profileService.saveDiscipline(userId(auth), studentId, disciplineId, data, file);
    }

    /** Xóa hồ sơ kỷ luật bắt buộc lý do (gửi trong body). */
    @PostMapping("/students/{studentId}/disciplines/{disciplineId}/delete")
    public void deleteDiscipline(Authentication auth, @PathVariable Long studentId, @PathVariable Long disciplineId,
                                 @RequestBody ReasonForm form) {
        profileService.deleteDiscipline(userId(auth), studentId, disciplineId, form == null ? null : form.reason());
    }

    @GetMapping("/students/{studentId}/disciplines/{disciplineId}/evidence")
    public ResponseEntity<Resource> disciplineEvidence(Authentication auth, @PathVariable Long studentId,
                                                       @PathVariable Long disciplineId) {
        return profileService.disciplineEvidence(userId(auth), studentId, disciplineId);
    }

    @GetMapping("/students/{studentId}/disciplines/{disciplineId}/history")
    public List<AuditDto> disciplineHistory(Authentication auth, @PathVariable Long studentId, @PathVariable Long disciplineId) {
        return profileService.disciplineHistory(userId(auth), studentId, disciplineId).stream().map(AuditDto::of).toList();
    }
}
