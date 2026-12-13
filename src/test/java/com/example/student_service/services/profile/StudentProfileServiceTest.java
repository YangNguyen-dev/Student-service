package com.example.student_service.services.profile;

import com.example.student_service.dtos.profile.ProfileDtos.*;
import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.common.FileStorageService;
import com.example.student_service.services.notification.NotificationServiceImp;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentProfileServiceTest {

    @Mock StudentProfileRepository profileRepository;
    @Mock StudentGuardianRepository guardianRepository;
    @Mock StudentRewardRepository rewardRepository;
    @Mock StudentDisciplineRepository disciplineRepository;
    @Mock AcademicYearRepository academicYearRepository;
    @Mock UserRepository userRepository;
    @Mock AccessService accessService;
    @Mock AuditService auditService;
    @Mock FileStorageService fileStorage;
    @Mock NotificationServiceImp notificationService;

    @InjectMocks StudentProfileService service;

    // ===== Quyền theo người xem =====

    @Test
    void subjectTeacherCannotSeeRestrictedSectionsOrEdit() {
        Permissions p = StudentProfileService.permissions(StudentProfileService.Viewer.TEACHER);

        assertFalse(p.canViewCircumstances());
        assertFalse(p.canViewDiscipline());
        assertFalse(p.canEditAll());
        assertFalse(p.canEditContact());
    }

    @Test
    void studentMayEditContactOnlyAndNeverSeesDiscipline() {
        Permissions p = StudentProfileService.permissions(StudentProfileService.Viewer.SELF);

        assertTrue(p.canEditContact());
        assertTrue(p.canViewCircumstances());
        assertFalse(p.canEditAll());
        assertFalse(p.canViewDiscipline());
        assertFalse(p.canManageDiscipline());
    }

    @Test
    void homeroomTeacherHasFullAccess() {
        Permissions p = StudentProfileService.permissions(StudentProfileService.Viewer.HOMEROOM);

        assertTrue(p.canEditAll());
        assertTrue(p.canViewDiscipline());
        assertTrue(p.canManageDiscipline());
        assertTrue(p.canVerify());
    }

    @Test
    void gradeLevelIsDerivedFromClassName() {
        assertEquals(11, StudentProfileService.gradeLevel(Classroom.builder().classroomName("11A2").build()));
        assertNull(StudentProfileService.gradeLevel(Classroom.builder().classroomName("Lớp chọn").build()));
        assertNull(StudentProfileService.gradeLevel(null));
    }

    @Test
    void citizenIdMustHave9Or12Digits() {
        ProfileData bad = new ProfileData();
        bad.setCitizenId("12345");
        ApiException ex = assertThrows(ApiException.class, () -> StudentProfileService.validate(bad));
        assertEquals(ErrorCode.INVALID_REQUEST, ex.getErrorCode());

        ProfileData ok = new ProfileData();
        ok.setCitizenId("012345678901");
        assertDoesNotThrow(() -> StudentProfileService.validate(ok));
    }

    // ===== Sửa hồ sơ =====

    @Test
    void studentSelfUpdateChangesContactFieldsOnly() {
        Student student = student();
        when(accessService.requireStudentById(11L)).thenReturn(student);
        when(profileRepository.findById(11L)).thenReturn(Optional.empty());
        ProfileData form = new ProfileData();
        form.setPhone("0912345678");
        form.setEthnicity("Kinh");          // nhóm lý lịch: HS không được sửa
        form.setCircumstanceLevel("Hộ nghèo"); // nhóm hoàn cảnh: HS không được sửa

        service.update(11L, 11L, form);

        ArgumentCaptor<StudentProfile> saved = ArgumentCaptor.forClass(StudentProfile.class);
        verify(profileRepository).save(saved.capture());
        assertEquals("0912345678", saved.getValue().getPhone());
        assertNull(saved.getValue().getEthnicity());
        assertNull(saved.getValue().getCircumstanceLevel());
        verify(auditService).log(eq(AuditLog.STUDENT_PROFILE), eq(11L), eq("UPDATE"), contains("phone"));
    }

    @Test
    void subjectTeacherCannotEditProfile() {
        Student student = student();
        Schedule lesson = new Schedule();
        lesson.setClassroom(student.getClassroom());
        Teacher teacher = Teacher.builder().id(3L).schedules(List.of(lesson)).build();
        when(accessService.requireStudentById(11L)).thenReturn(student);
        when(accessService.isAdmin(3L)).thenReturn(false);
        when(accessService.findTeacher(3L)).thenReturn(Optional.of(teacher));

        ApiException ex = assertThrows(ApiException.class, () -> service.update(3L, 11L, new ProfileData()));

        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
        verify(profileRepository, never()).save(any());
    }

    @Test
    void studentOwnProfileDoesNotLoadDisciplines() {
        Student student = student();
        when(accessService.findStudent(11L)).thenReturn(Optional.of(student));
        when(profileRepository.findById(11L)).thenReturn(Optional.empty());

        ProfileView view = service.myProfile(11L);

        assertNull(view.disciplines());
        assertEquals("SELF", view.permissions().viewerKind());
        verifyNoInteractions(disciplineRepository);
    }

    @Test
    void needUpdateStatusRequiresNote() {
        Student student = student();
        when(accessService.requireStudentById(11L)).thenReturn(student);
        when(accessService.isAdmin(1L)).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> service.setStatus(1L, 11L,
                new StatusForm(StudentProfile.VerificationStatus.NEED_UPDATE, " ")));

        assertEquals(ErrorCode.REASON_REQUIRED, ex.getErrorCode());
        verify(profileRepository, never()).save(any());
    }

    // ===== Kỷ luật =====

    @Test
    void newDisciplineMustBeConfirmedAsVerified() {
        Student student = student();
        when(accessService.requireStudentById(11L)).thenReturn(student);
        when(accessService.isAdmin(1L)).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> service.saveDiscipline(1L, 11L, null,
                discipline(false, null), null));

        assertEquals(ErrorCode.DISCIPLINE_NOT_VERIFIED, ex.getErrorCode());
        verify(disciplineRepository, never()).save(any());
    }

    @Test
    void editingDisciplineRequiresChangeReason() {
        Student student = student();
        when(accessService.requireStudentById(11L)).thenReturn(student);
        when(accessService.isAdmin(1L)).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> service.saveDiscipline(1L, 11L, 4L,
                discipline(true, ""), null));

        assertEquals(ErrorCode.REASON_REQUIRED, ex.getErrorCode());
        verify(disciplineRepository, never()).save(any());
    }

    @Test
    void studentCannotManageDiscipline() {
        Student student = student();
        when(accessService.requireStudentById(11L)).thenReturn(student);

        ApiException ex = assertThrows(ApiException.class, () -> service.saveDiscipline(11L, 11L, null,
                discipline(true, null), null));

        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
    }

    // ===== helpers =====

    static Student student() {
        User u = User.builder().userId(11L).username("hs11").fullName("Nguyễn Văn A").build();
        Teacher homeroom = Teacher.builder().id(2L).build();
        Classroom c = Classroom.builder().classId(1L).classroomName("10A1").homeroomTeacher(homeroom).build();
        return Student.builder().id(11L).user(u).studentCode("HS011").classroom(c).build();
    }

    static DisciplineForm discipline(boolean confirmed, String changeReason) {
        return new DisciplineForm("Đi học muộn nhiều lần", LocalDate.now().minusDays(3), "Nề nếp", "Khiển trách",
                "Trường", "GVCN", "Hiệu trưởng", LocalDate.now().minusDays(1), null, null, confirmed, changeReason, false);
    }
}
