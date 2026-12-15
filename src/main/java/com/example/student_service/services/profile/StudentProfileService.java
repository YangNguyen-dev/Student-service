package com.example.student_service.services.profile;

import com.example.student_service.dtos.profile.ProfileDtos.*;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.common.FileStorageService;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.beans.BeanWrapper;
import org.springframework.beans.BeanWrapperImpl;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Hồ sơ HS THPT.
 * Người xem: ADMIN, HOMEROOM (GVCN lớp), TEACHER (GV dạy lớp), SELF (chính HS). Người khác không xem được.
 * - Lý lịch, tuyển sinh, liên lạc, gia đình, khen thưởng: cả 4 loại người xem.
 * - Hoàn cảnh gia đình: ADMIN, HOMEROOM, SELF.
 * - Kỷ luật: chỉ ADMIN và HOMEROOM; HS không xem/sửa/xóa.
 * - Sửa: ADMIN/HOMEROOM sửa toàn bộ; SELF chỉ sửa liên lạc + thông tin cha mẹ/người giám hộ.
 * Mọi thay đổi ghi nhật ký (chỉ tên trường, không ghi giá trị nhạy cảm).
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class StudentProfileService {

    public enum Viewer { ADMIN, HOMEROOM, TEACHER, SELF }

    static final String REWARD_FOLDER = "reward";
    static final String DISCIPLINE_FOLDER = "discipline";

    static final List<String> BACKGROUND = List.of("ethnicity", "nationality", "religion", "placeOfBirth", "hometown",
            "citizenId", "citizenIdIssuedDate", "citizenIdIssuedPlace", "permanentAddress", "currentAddress",
            "unionJoinDate", "classPosition");
    static final List<String> ADMISSION = List.of("admissionYear", "admissionGrade", "admissionMethod",
            "admissionPreference", "admissionScore", "admissionScoreDetail", "priorityScore", "juniorHighSchool",
            "juniorHighGraduationYear", "enrollmentDate", "enrollmentStatus");
    static final List<String> CONTACT = List.of("phone", "schoolEmail", "personalEmail", "emergencyContactName",
            "emergencyContactRelation", "emergencyContactPhone");
    static final List<String> CIRCUMSTANCE = List.of("householdSize", "siblingsCount", "circumstanceLevel",
            "policyCategory", "circumstanceNote");

    static final Pattern PHONE = Pattern.compile("^[0-9+ ().-]{8,20}$");
    static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    static final Pattern CITIZEN_ID = Pattern.compile("^(\\d{9}|\\d{12})$");
    static final Pattern GRADE = Pattern.compile("^(\\d{1,2})");

    StudentProfileRepository profileRepository;
    StudentGuardianRepository guardianRepository;
    StudentRewardRepository rewardRepository;
    StudentDisciplineRepository disciplineRepository;
    AcademicYearRepository academicYearRepository;
    UserRepository userRepository;
    AccessService accessService;
    AuditService auditService;
    FileStorageService fileStorage;
    NotificationServiceImp notificationService;

    // ===== Quyền =====

    /** Loại người xem đối với HS; không có quyền → FORBIDDEN. */
    public Viewer viewerOf(Long userId, Student student) {
        if (userId == null) throw new ApiException(ErrorCode.FORBIDDEN);
        if (userId.equals(student.getId())) return Viewer.SELF;
        if (accessService.isAdmin(userId)) return Viewer.ADMIN;
        Classroom c = student.getClassroom();
        if (c != null && AccessService.isHomeroomTeacher(userId, c)) return Viewer.HOMEROOM;
        Optional<Teacher> t = accessService.findTeacher(userId);
        if (t.isPresent() && c != null && AccessService.teachesClass(t.get(), c.getClassId())) return Viewer.TEACHER;
        throw new ApiException(ErrorCode.FORBIDDEN, "Bạn không có quyền xem hồ sơ học sinh này");
    }

    static boolean isStaffEditor(Viewer v) {
        return v == Viewer.ADMIN || v == Viewer.HOMEROOM;
    }

    static boolean canViewCircumstances(Viewer v) {
        return v == Viewer.ADMIN || v == Viewer.HOMEROOM || v == Viewer.SELF;
    }

    static boolean canViewDiscipline(Viewer v) {
        return v == Viewer.ADMIN || v == Viewer.HOMEROOM;
    }

    static Permissions permissions(Viewer v) {
        boolean staff = isStaffEditor(v);
        return new Permissions(v.name(), staff, staff || v == Viewer.SELF, canViewCircumstances(v),
                canViewDiscipline(v), staff, staff, staff);
    }

    /** Năm học (mới nhất trước) để chọn trong form khen thưởng / kỷ luật. */
    public List<java.util.Map<String, Object>> academicYearOptions() {
        return academicYearRepository.findAll().stream()
                .sorted(java.util.Comparator.comparing(com.example.student_service.entities.AcademicYear::getStartDate,
                        java.util.Comparator.nullsLast(java.util.Comparator.reverseOrder())))
                .map(y -> {
                    java.util.Map<String, Object> m = new java.util.LinkedHashMap<>();
                    m.put("id", y.getId());
                    m.put("name", y.getName());
                    return m;
                }).toList();
    }

    // ===== Xem hồ sơ =====

    public ProfileView view(Long userId, Long studentId) {
        Student student = accessService.requireStudentById(studentId);
        Viewer v = viewerOf(userId, student);
        return buildView(student, v);
    }

    public ProfileView myProfile(Long userId) {
        Student student = accessService.findStudent(userId).orElseThrow(() -> new ApiException(ErrorCode.STUDENT_NOT_FOUND));
        return buildView(student, Viewer.SELF);
    }

    ProfileView buildView(Student student, Viewer v) {
        StudentProfile p = profileRepository.findById(student.getId()).orElse(null);
        ProfileData data = new ProfileData();
        if (p != null) {
            List<String> visible = new ArrayList<>(BACKGROUND);
            visible.addAll(ADMISSION);
            visible.addAll(CONTACT);
            if (canViewCircumstances(v)) visible.addAll(CIRCUMSTANCE);
            BeanWrapper src = new BeanWrapperImpl(p), dst = new BeanWrapperImpl(data);
            for (String f : visible) dst.setPropertyValue(f, src.getPropertyValue(f));
        }
        Classroom c = student.getClassroom();
        List<GuardianDto> guardians = guardianRepository.findByStudent_IdOrderByGuardianIdAsc(student.getId()).stream()
                .map(StudentProfileService::toDto).toList();
        List<RewardDto> rewards = rewardRepository.findByStudent_IdOrderByAwardDateDesc(student.getId()).stream()
                .map(StudentProfileService::toDto).toList();
        List<DisciplineDto> disciplines = canViewDiscipline(v)
                ? disciplineRepository.findByStudent_IdOrderByViolationDateDesc(student.getId()).stream()
                .map(StudentProfileService::toDto).toList()
                : null;
        User u = student.getUser();
        return new ProfileView(student.getId(), student.getStudentCode(), AccessService.displayName(u), u.getEmail(),
                u.getAvatarUrl(), student.getDateOfBirth(), student.getGender() == null ? null : student.getGender().name(),
                c == null ? null : c.getClassId(), c == null ? null : c.getClassroomName(), gradeLevel(c),
                c == null || c.getHomeroomTeacher() == null ? null : AccessService.displayName(c.getHomeroomTeacher().getUser()),
                data,
                p == null ? StudentProfile.VerificationStatus.DRAFT : p.getVerificationStatus(),
                p == null ? null : p.getVerificationNote(),
                p == null ? null : AccessService.displayName(p.getVerifiedBy()),
                p == null ? null : p.getVerifiedAt(), p == null ? null : p.getUpdatedAt(),
                guardians, rewards, disciplines, permissions(v));
    }

    /** Khối (10/11/12) suy từ tên lớp, VD "10A1" → 10. */
    public static Integer gradeLevel(Classroom c) {
        if (c == null || c.getClassroomName() == null) return null;
        Matcher m = GRADE.matcher(c.getClassroomName().trim());
        return m.find() ? Integer.valueOf(m.group(1)) : null;
    }

    // ===== Sửa hồ sơ =====

    @Transactional
    public ProfileView update(Long userId, Long studentId, ProfileData form) {
        Student student = accessService.requireStudentById(studentId);
        Viewer v = viewerOf(userId, student);
        if (v == Viewer.TEACHER) throw new ApiException(ErrorCode.FORBIDDEN, "Chỉ GVCN hoặc Admin được sửa hồ sơ");
        if (form == null) throw new ApiException(ErrorCode.INVALID_REQUEST);
        validate(form);

        List<String> editable = new ArrayList<>(CONTACT);
        if (isStaffEditor(v)) {
            editable.addAll(BACKGROUND);
            editable.addAll(ADMISSION);
            editable.addAll(CIRCUMSTANCE);
        }
        StudentProfile p = profileRepository.findById(studentId)
                .orElseGet(() -> StudentProfile.builder().student(student).build());
        BeanWrapper src = new BeanWrapperImpl(form), dst = new BeanWrapperImpl(p);
        List<String> changed = new ArrayList<>();
        for (String f : editable) {
            Object value = src.getPropertyValue(f);
            if (value instanceof String s) value = s.isBlank() ? null : s.trim();
            if (!Objects.equals(value, dst.getPropertyValue(f))) {
                dst.setPropertyValue(f, value);
                changed.add(f);
            }
        }
        if (changed.isEmpty() && p.getStudentId() != null) return buildView(student, v);

        // HS tự cập nhật → hồ sơ cần GVCN xác minh lại
        if (v == Viewer.SELF && p.getVerificationStatus() != StudentProfile.VerificationStatus.DRAFT) {
            p.setVerificationStatus(StudentProfile.VerificationStatus.DRAFT);
            notifyHomeroom(student, "Học sinh cập nhật hồ sơ",
                    AccessService.displayName(student.getUser()) + " đã cập nhật hồ sơ, cần xác minh lại.");
        }
        profileRepository.save(p);
        auditService.log(AuditLog.STUDENT_PROFILE, studentId, "UPDATE", "Cập nhật: " + String.join(", ", changed));
        return buildView(student, v);
    }

    @Transactional
    public ProfileView updateMine(Long userId, ProfileData form) {
        Student student = accessService.findStudent(userId).orElseThrow(() -> new ApiException(ErrorCode.STUDENT_NOT_FOUND));
        return update(userId, student.getId(), form);
    }

    /** GVCN/Admin đánh dấu hồ sơ: cần cập nhật / đã xác minh. */
    @Transactional
    public ProfileView setStatus(Long userId, Long studentId, StatusForm form) {
        Student student = accessService.requireStudentById(studentId);
        Viewer v = viewerOf(userId, student);
        if (!isStaffEditor(v)) throw new ApiException(ErrorCode.FORBIDDEN);
        if (form == null || form.status() == null) throw new ApiException(ErrorCode.INVALID_REQUEST);
        String note = form.note() == null || form.note().isBlank() ? null : form.note().trim();
        if (form.status() == StudentProfile.VerificationStatus.NEED_UPDATE && note == null) {
            throw new ApiException(ErrorCode.REASON_REQUIRED, "Ghi rõ nội dung học sinh cần cập nhật");
        }
        StudentProfile p = profileRepository.findById(studentId)
                .orElseGet(() -> StudentProfile.builder().student(student).build());
        p.setVerificationStatus(form.status());
        p.setVerificationNote(note);
        if (form.status() == StudentProfile.VerificationStatus.VERIFIED) {
            p.setVerifiedBy(accessService.requireUser(userId));
            p.setVerifiedAt(LocalDateTime.now());
        }
        profileRepository.save(p);
        auditService.log(AuditLog.STUDENT_PROFILE, studentId, form.status().name(), note);
        if (form.status() == StudentProfile.VerificationStatus.NEED_UPDATE) {
            notificationService.create(student.getUser(), "Hồ sơ cần cập nhật",
                    "Nhà trường đề nghị bạn cập nhật hồ sơ: " + truncate(note, 500), "PROFILE", "/student/profile?tab=record");
        } else if (form.status() == StudentProfile.VerificationStatus.VERIFIED) {
            notificationService.create(student.getUser(), "Hồ sơ đã được xác minh",
                    "Hồ sơ học sinh của bạn đã được xác minh.", "PROFILE", "/student/profile?tab=record");
        }
        return buildView(student, v);
    }

    // ===== Cha mẹ / người giám hộ =====

    @Transactional
    public GuardianDto saveGuardian(Long userId, Long studentId, Long guardianId, GuardianDto form) {
        Student student = accessService.requireStudentById(studentId);
        Viewer v = viewerOf(userId, student);
        if (v == Viewer.TEACHER) throw new ApiException(ErrorCode.FORBIDDEN);
        if (form == null || form.relationship() == null || form.fullName() == null || form.fullName().isBlank()) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập quan hệ và họ tên");
        }
        checkPhone(form.phone(), "Số điện thoại phụ huynh");
        checkEmail(form.email(), "Email phụ huynh");
        checkYear(form.birthYear(), 1900, LocalDate.now().getYear(), "Năm sinh phụ huynh");

        StudentGuardian g;
        if (guardianId == null) {
            g = StudentGuardian.builder().student(student).build();
        } else {
            g = guardianRepository.findById(guardianId)
                    .filter(x -> x.getStudent().getId().equals(studentId))
                    .orElseThrow(() -> new ApiException(ErrorCode.GUARDIAN_NOT_FOUND));
        }
        g.setRelationship(form.relationship());
        g.setFullName(form.fullName().trim());
        g.setBirthYear(form.birthYear());
        g.setOccupation(blank(form.occupation()));
        g.setWorkplace(blank(form.workplace()));
        g.setPhone(blank(form.phone()));
        g.setEmail(blank(form.email()));
        g.setAddress(blank(form.address()));
        g.setPrimaryContact(Boolean.TRUE.equals(form.primaryContact()));
        List<StudentGuardian> all = guardianRepository.findByStudent_IdOrderByGuardianIdAsc(studentId);
        if (all.isEmpty() || (guardianId == null && all.stream().noneMatch(x -> Boolean.TRUE.equals(x.getPrimaryContact())))) {
            g.setPrimaryContact(true); // luôn có một liên hệ chính
        }
        g = guardianRepository.save(g);
        if (Boolean.TRUE.equals(g.getPrimaryContact())) {
            for (StudentGuardian other : all) {
                if (!other.getGuardianId().equals(g.getGuardianId()) && Boolean.TRUE.equals(other.getPrimaryContact())) {
                    other.setPrimaryContact(false);
                    guardianRepository.save(other);
                }
            }
        }
        auditService.log(AuditLog.STUDENT_PROFILE, studentId, guardianId == null ? "ADD_GUARDIAN" : "UPDATE_GUARDIAN",
                g.getRelationship() + ": " + g.getFullName());
        return toDto(g);
    }

    @Transactional
    public void deleteGuardian(Long userId, Long studentId, Long guardianId) {
        Student student = accessService.requireStudentById(studentId);
        Viewer v = viewerOf(userId, student);
        if (v == Viewer.TEACHER) throw new ApiException(ErrorCode.FORBIDDEN);
        StudentGuardian g = guardianRepository.findById(guardianId)
                .filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.GUARDIAN_NOT_FOUND));
        guardianRepository.delete(g);
        if (Boolean.TRUE.equals(g.getPrimaryContact())) {
            guardianRepository.findByStudent_IdOrderByGuardianIdAsc(studentId).stream()
                    .filter(x -> !x.getGuardianId().equals(guardianId)).findFirst()
                    .ifPresent(x -> {
                        x.setPrimaryContact(true);
                        guardianRepository.save(x);
                    });
        }
        auditService.log(AuditLog.STUDENT_PROFILE, studentId, "DELETE_GUARDIAN", g.getRelationship() + ": " + g.getFullName());
    }

    // ===== Khen thưởng =====

    @Transactional
    public RewardDto saveReward(Long userId, Long studentId, Long rewardId, RewardForm form, MultipartFile evidence) {
        Student student = accessService.requireStudentById(studentId);
        requireStaff(userId, student);
        if (form == null || form.title() == null || form.title().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập tên khen thưởng");
        if (form.awardDate() != null && form.awardDate().isAfter(LocalDate.now())) {
            throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Ngày khen thưởng không được ở tương lai");
        }
        StudentReward r = rewardId == null ? StudentReward.builder().student(student).createdBy(userId).build()
                : rewardRepository.findById(rewardId).filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.REWARD_NOT_FOUND));
        r.setTitle(form.title().trim());
        r.setRewardForm(blank(form.rewardForm()));
        r.setField(blank(form.field()));
        r.setLevel(blank(form.level()));
        r.setAcademicYear(form.academicYearId() == null ? null : academicYearRepository.findById(form.academicYearId())
                .orElseThrow(() -> new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND)));
        r.setAwardDate(form.awardDate());
        r.setIssuedBy(blank(form.issuedBy()));
        r.setNote(blank(form.note()));
        applyEvidence(evidence, Boolean.TRUE.equals(form.removeEvidence()), REWARD_FOLDER,
                r.getEvidenceName(), (n, o) -> { r.setEvidenceName(n); r.setEvidenceOriginalName(o); });
        StudentReward saved = rewardRepository.save(r);
        auditService.log(AuditLog.STUDENT_REWARD, saved.getRewardId(), rewardId == null ? "CREATE" : "UPDATE",
                "HS " + student.getStudentCode() + ": " + saved.getTitle());
        if (rewardId == null) {
            notificationService.create(student.getUser(), "Khen thưởng mới",
                    "Bạn được ghi nhận khen thưởng: " + saved.getTitle(), "PROFILE", "/student/profile?tab=rewards");
        }
        return toDto(saved);
    }

    @Transactional
    public void deleteReward(Long userId, Long studentId, Long rewardId) {
        Student student = accessService.requireStudentById(studentId);
        requireStaff(userId, student);
        StudentReward r = rewardRepository.findById(rewardId).filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.REWARD_NOT_FOUND));
        rewardRepository.delete(r);
        fileStorage.delete(REWARD_FOLDER, r.getEvidenceName());
        auditService.log(AuditLog.STUDENT_REWARD, rewardId, "DELETE", "HS " + student.getStudentCode() + ": " + r.getTitle());
    }

    public ResponseEntity<Resource> rewardEvidence(Long userId, Long studentId, Long rewardId) {
        Student student = accessService.requireStudentById(studentId);
        viewerOf(userId, student);
        StudentReward r = rewardRepository.findById(rewardId).filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.REWARD_NOT_FOUND));
        return fileStorage.download(REWARD_FOLDER, r.getEvidenceName(), r.getEvidenceOriginalName());
    }

    // ===== Kỷ luật =====

    @Transactional
    public DisciplineDto saveDiscipline(Long userId, Long studentId, Long disciplineId, DisciplineForm form, MultipartFile evidence) {
        Student student = accessService.requireStudentById(studentId);
        Viewer v = requireStaff(userId, student);
        if (form == null) throw new ApiException(ErrorCode.INVALID_REQUEST);
        if (disciplineId == null && !Boolean.TRUE.equals(form.confirmedVerified())) throw new ApiException(ErrorCode.DISCIPLINE_NOT_VERIFIED);
        if (disciplineId != null && (form.changeReason() == null || form.changeReason().isBlank())) {
            throw new ApiException(ErrorCode.REASON_REQUIRED, "Nhập lý do chỉnh sửa hồ sơ kỷ luật");
        }
        if (form.content() == null || form.content().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập nội dung vi phạm");
        if (form.actionTaken() == null || form.actionTaken().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập hình thức xử lý");
        if (form.violationDate() == null || form.violationDate().isAfter(LocalDate.now())) {
            throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Ngày vi phạm không hợp lệ");
        }
        if (form.decisionDate() != null && form.decisionDate().isBefore(form.violationDate())) {
            throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Ngày quyết định không được trước ngày vi phạm");
        }
        StudentDiscipline d = disciplineId == null ? StudentDiscipline.builder().student(student).createdBy(userId).build()
                : disciplineRepository.findById(disciplineId).filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.DISCIPLINE_NOT_FOUND));
        String before = disciplineId == null ? null : describe(d);
        d.setContent(truncate(form.content().trim(), 1000));
        d.setViolationDate(form.violationDate());
        d.setField(blank(form.field()));
        d.setActionTaken(form.actionTaken().trim());
        d.setDecisionLevel(blank(form.decisionLevel()));
        d.setRecordedBy(blank(form.recordedBy()));
        d.setDecidedBy(blank(form.decidedBy()));
        d.setDecisionDate(form.decisionDate());
        d.setAcademicYear(form.academicYearId() == null ? null : academicYearRepository.findById(form.academicYearId())
                .orElseThrow(() -> new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND)));
        d.setNote(blank(form.note()));
        applyEvidence(evidence, Boolean.TRUE.equals(form.removeEvidence()), DISCIPLINE_FOLDER,
                d.getEvidenceName(), (n, o) -> { d.setEvidenceName(n); d.setEvidenceOriginalName(o); });
        StudentDiscipline saved = disciplineRepository.save(d);
        if (disciplineId == null) {
            auditService.log(AuditLog.STUDENT_DISCIPLINE, saved.getDisciplineId(), "CREATE", describe(saved));
            notifyDiscipline(student, v);
        } else {
            auditService.log(AuditLog.STUDENT_DISCIPLINE, saved.getDisciplineId(), "UPDATE",
                    "Lý do: " + form.changeReason().trim() + " | Trước: " + before + " | Sau: " + describe(saved));
        }
        return toDto(saved);
    }

    @Transactional
    public void deleteDiscipline(Long userId, Long studentId, Long disciplineId, String reason) {
        Student student = accessService.requireStudentById(studentId);
        requireStaff(userId, student);
        if (reason == null || reason.isBlank()) throw new ApiException(ErrorCode.REASON_REQUIRED);
        StudentDiscipline d = disciplineRepository.findById(disciplineId).filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.DISCIPLINE_NOT_FOUND));
        auditService.log(AuditLog.STUDENT_DISCIPLINE, disciplineId, "DELETE", "Lý do: " + reason.trim() + " | " + describe(d));
        disciplineRepository.delete(d);
        fileStorage.delete(DISCIPLINE_FOLDER, d.getEvidenceName());
    }

    public ResponseEntity<Resource> disciplineEvidence(Long userId, Long studentId, Long disciplineId) {
        Student student = accessService.requireStudentById(studentId);
        requireStaff(userId, student);
        StudentDiscipline d = disciplineRepository.findById(disciplineId).filter(x -> x.getStudent().getId().equals(studentId))
                .orElseThrow(() -> new ApiException(ErrorCode.DISCIPLINE_NOT_FOUND));
        return fileStorage.download(DISCIPLINE_FOLDER, d.getEvidenceName(), d.getEvidenceOriginalName());
    }

    public List<AuditLog> disciplineHistory(Long userId, Long studentId, Long disciplineId) {
        Student student = accessService.requireStudentById(studentId);
        requireStaff(userId, student);
        return auditService.history(AuditLog.STUDENT_DISCIPLINE, disciplineId);
    }

    public List<AuditLog> profileHistory(Long userId, Long studentId) {
        Student student = accessService.requireStudentById(studentId);
        requireStaff(userId, student);
        return auditService.history(AuditLog.STUDENT_PROFILE, studentId);
    }

    // ===== helpers =====

    private Viewer requireStaff(Long userId, Student student) {
        Viewer v = viewerOf(userId, student);
        if (!isStaffEditor(v)) throw new ApiException(ErrorCode.FORBIDDEN, "Chỉ GVCN hoặc Admin được thực hiện");
        return v;
    }

    /** Thông báo kỷ luật chỉ ghi chung chung, không nêu chi tiết; người nhận mở màn hình có kiểm tra quyền. */
    private void notifyDiscipline(Student student, Viewer actor) {
        String msg = "Có cập nhật hồ sơ kỷ luật của học sinh " + student.getStudentCode() + ". Xem chi tiết trong hồ sơ.";
        if (actor == Viewer.ADMIN) {
            Classroom c = student.getClassroom();
            if (c != null && c.getHomeroomTeacher() != null) {
                notificationService.create(c.getHomeroomTeacher().getUser(), "Cập nhật hồ sơ học sinh", msg, "PROFILE",
                        "/teacher/students/" + student.getId() + "/profile?tab=discipline");
            }
        } else {
            for (User admin : userRepository.findActiveByRole(Roles.ADMIN)) {
                notificationService.create(admin, "Cập nhật hồ sơ học sinh", msg, "PROFILE",
                        "/admin/students/" + student.getId() + "/profile?tab=discipline");
            }
        }
    }

    private void notifyHomeroom(Student student, String title, String msg) {
        Classroom c = student.getClassroom();
        if (c != null && c.getHomeroomTeacher() != null) {
            notificationService.create(c.getHomeroomTeacher().getUser(), title, msg, "PROFILE", "/teacher/students/" + student.getId() + "/profile");
        } else {
            for (User admin : userRepository.findActiveByRole(Roles.ADMIN)) {
                notificationService.create(admin, title, msg, "PROFILE", "/admin/students/" + student.getId() + "/profile");
            }
        }
    }

    private void applyEvidence(MultipartFile file, boolean remove, String folder, String current,
                               java.util.function.BiConsumer<String, String> setter) {
        if (file != null && !file.isEmpty()) {
            FileStorageService.StoredFile stored = fileStorage.store(file, folder);
            fileStorage.delete(folder, current);
            setter.accept(stored.storedName(), stored.originalName());
        } else if (remove && current != null) {
            fileStorage.delete(folder, current);
            setter.accept(null, null);
        }
    }

    static void validate(ProfileData f) {
        checkPhone(f.getPhone(), "Số điện thoại");
        checkPhone(f.getEmergencyContactPhone(), "Số điện thoại liên hệ khẩn cấp");
        checkEmail(f.getSchoolEmail(), "Email trường");
        checkEmail(f.getPersonalEmail(), "Email cá nhân");
        if (f.getCitizenId() != null && !f.getCitizenId().isBlank() && !CITIZEN_ID.matcher(f.getCitizenId().trim()).matches()) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Số CCCD/CMND phải gồm 9 hoặc 12 chữ số");
        }
        int year = LocalDate.now().getYear();
        checkYear(f.getAdmissionYear(), 2000, year + 1, "Năm tuyển sinh");
        checkYear(f.getJuniorHighGraduationYear(), 2000, year + 1, "Năm tốt nghiệp THCS");
        if (f.getAdmissionGrade() != null && (f.getAdmissionGrade() < 10 || f.getAdmissionGrade() > 12)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Khối nhập học phải là 10, 11 hoặc 12");
        }
        if (f.getAdmissionScore() != null && (f.getAdmissionScore() < 0 || f.getAdmissionScore() > 100)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Điểm tuyển sinh không hợp lệ");
        }
        if (f.getPriorityScore() != null && (f.getPriorityScore() < 0 || f.getPriorityScore() > 10)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Điểm ưu tiên không hợp lệ");
        }
        if (f.getHouseholdSize() != null && (f.getHouseholdSize() < 1 || f.getHouseholdSize() > 50)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Số thành viên gia đình không hợp lệ");
        }
        if (f.getSiblingsCount() != null && (f.getSiblingsCount() < 0 || f.getSiblingsCount() > 30)) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Số anh chị em không hợp lệ");
        }
        if (f.getCitizenIdIssuedDate() != null && f.getCitizenIdIssuedDate().isAfter(LocalDate.now())) {
            throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Ngày cấp CCCD không hợp lệ");
        }
    }

    static void checkPhone(String v, String label) {
        if (v != null && !v.isBlank() && !PHONE.matcher(v.trim()).matches()) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, label + " không hợp lệ");
        }
    }

    static void checkEmail(String v, String label) {
        if (v != null && !v.isBlank() && !EMAIL.matcher(v.trim()).matches()) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, label + " không hợp lệ");
        }
    }

    static void checkYear(Integer v, int min, int max, String label) {
        if (v != null && (v < min || v > max)) throw new ApiException(ErrorCode.INVALID_REQUEST, label + " không hợp lệ");
    }

    static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }

    static String describe(StudentDiscipline d) {
        return d.getViolationDate() + " · " + d.getActionTaken() + " · " + truncate(d.getContent(), 200);
    }

    static GuardianDto toDto(StudentGuardian g) {
        return new GuardianDto(g.getGuardianId(), g.getRelationship(), g.getFullName(), g.getBirthYear(), g.getOccupation(),
                g.getWorkplace(), g.getPhone(), g.getEmail(), g.getAddress(), g.getPrimaryContact());
    }

    static RewardDto toDto(StudentReward r) {
        return new RewardDto(r.getRewardId(), r.getTitle(), r.getRewardForm(), r.getField(), r.getLevel(),
                r.getAcademicYear() == null ? null : r.getAcademicYear().getId(),
                r.getAcademicYear() == null ? null : r.getAcademicYear().getName(),
                r.getAwardDate(), r.getIssuedBy(), r.getEvidenceOriginalName(), r.getNote(), r.getCreatedAt());
    }

    static DisciplineDto toDto(StudentDiscipline d) {
        return new DisciplineDto(d.getDisciplineId(), d.getContent(), d.getViolationDate(), d.getField(), d.getActionTaken(),
                d.getDecisionLevel(), d.getRecordedBy(), d.getDecidedBy(), d.getDecisionDate(),
                d.getAcademicYear() == null ? null : d.getAcademicYear().getId(),
                d.getAcademicYear() == null ? null : d.getAcademicYear().getName(),
                d.getEvidenceOriginalName(), d.getNote(), d.getCreatedAt(), d.getUpdatedAt());
    }
}
