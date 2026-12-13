package com.example.student_service.services.leave;

import com.example.student_service.dtos.leave.LeaveDtos.*;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.LeaveRequestRepository;
import com.example.student_service.repositories.UserRepository;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LeaveRequestServiceTest {

    @Mock LeaveRequestRepository leaveRepository;
    @Mock UserRepository userRepository;
    @Mock AccessService accessService;
    @Mock AuditService auditService;
    @Mock FileStorageService fileStorage;
    @Mock NotificationServiceImp notificationService;

    @InjectMocks LeaveRequestService service;

    static final LocalDate TODAY = LocalDate.now();

    // ===== Kiểm tra khoảng nghỉ (thuần, không cần mock) =====

    @Test
    void validateRangesRejectsOverlappingRangesInOneRequest() {
        List<RangeDto> ranges = List.of(
                full(TODAY.plusDays(1), TODAY.plusDays(3)),
                full(TODAY.plusDays(3), TODAY.plusDays(4)));

        ApiException ex = assertThrows(ApiException.class, () -> LeaveRequestService.validateRanges(ranges));

        assertEquals(ErrorCode.LEAVE_OVERLAPPING_RANGES, ex.getErrorCode());
    }

    @Test
    void validateRangesAllowsMorningAndAfternoonOfSameDay() {
        LocalDate d = TODAY.plusDays(2);
        List<RangeDto> out = LeaveRequestService.validateRanges(List.of(
                new RangeDto(d, d, LeaveRequestRange.Session.AFTERNOON, null, null),
                new RangeDto(d, d, LeaveRequestRange.Session.MORNING, null, null)));

        assertEquals(2, out.size());
    }

    @Test
    void validateRangesRejectsRetroactiveRequestOlderThan30Days() {
        ApiException ex = assertThrows(ApiException.class,
                () -> LeaveRequestService.validateRanges(List.of(full(TODAY.minusDays(31), TODAY.minusDays(31)))));

        assertEquals(ErrorCode.INVALID_DATE_RANGE, ex.getErrorCode());
    }

    @Test
    void validateRangesRejectsMoreThanTenRanges() {
        List<RangeDto> ranges = new ArrayList<>();
        for (int i = 0; i < 11; i++) ranges.add(full(TODAY.plusDays(i * 2L + 1), TODAY.plusDays(i * 2L + 1)));

        ApiException ex = assertThrows(ApiException.class, () -> LeaveRequestService.validateRanges(ranges));

        assertEquals(ErrorCode.INVALID_REQUEST, ex.getErrorCode());
    }

    @Test
    void validateRangesRejectsReversedPeriodRange() {
        LocalDate d = TODAY.plusDays(1);
        ApiException ex = assertThrows(ApiException.class, () -> LeaveRequestService.validateRanges(
                List.of(new RangeDto(d, d, LeaveRequestRange.Session.PERIODS, 5, 3))));

        assertEquals(ErrorCode.INVALID_PERIOD_RANGE, ex.getErrorCode());
    }

    @Test
    void validateRangesRejectsHalfDaySpanningSeveralDays() {
        ApiException ex = assertThrows(ApiException.class, () -> LeaveRequestService.validateRanges(
                List.of(new RangeDto(TODAY.plusDays(1), TODAY.plusDays(2), LeaveRequestRange.Session.MORNING, null, null))));

        assertEquals(ErrorCode.INVALID_DATE_RANGE, ex.getErrorCode());
    }

    // ===== Gửi / sửa đơn =====

    @Test
    void createStudentLeaveIsPendingRetroactiveAndCountsDays() {
        User user = user(11L, Roles.STUDENT);
        Classroom c = Classroom.builder().classId(1L).classroomName("10A1").build();
        Student student = Student.builder().id(11L).user(user).classroom(c).build();
        when(accessService.requireUser(11L)).thenReturn(user);
        when(accessService.findStudent(11L)).thenReturn(Optional.of(student));
        when(leaveRepository.findByRequester_UserIdAndStatusIn(eq(11L), anyList())).thenReturn(Collections.emptyList());
        when(leaveRepository.save(any(LeaveRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        LeaveResponse res = service.create(11L, form(full(TODAY.minusDays(1), TODAY)), null);

        assertEquals(LeaveRequest.Status.PENDING, res.status());
        assertEquals(LeaveRequest.RequesterRole.STUDENT, res.requesterRole());
        assertTrue(res.retroactive());
        assertEquals(2.0, res.totalDays());
        assertEquals("Quản trị viên (lớp chưa có GVCN)", res.approverLabel());
    }

    @Test
    void createRejectsRangeOverlappingAnotherActiveLeave() {
        User user = user(2L, Roles.TEACHER);
        LeaveRequest other = LeaveRequest.builder().leaveId(9L).requester(user)
                .requesterRole(LeaveRequest.RequesterRole.TEACHER).status(LeaveRequest.Status.APPROVED).build();
        LocalDate d = TODAY.plusDays(5);
        other.getRanges().add(LeaveRequestRange.builder().fromDate(d).toDate(d).session(LeaveRequestRange.Session.FULL_DAY).build());
        when(accessService.requireUser(2L)).thenReturn(user);
        when(leaveRepository.findByRequester_UserIdAndStatusIn(eq(2L), anyList())).thenReturn(List.of(other));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.create(2L, form(new RangeDto(d, d, LeaveRequestRange.Session.PERIODS, 2, 3)), null));

        assertEquals(ErrorCode.LEAVE_OVERLAPPING_RANGES, ex.getErrorCode());
        verify(leaveRepository, never()).save(any());
    }

    @Test
    void approvedLeaveCannotBeEdited() {
        User user = user(2L, Roles.TEACHER);
        LeaveRequest leave = LeaveRequest.builder().leaveId(5L).requester(user)
                .requesterRole(LeaveRequest.RequesterRole.TEACHER).status(LeaveRequest.Status.APPROVED).build();
        when(leaveRepository.findById(5L)).thenReturn(Optional.of(leave));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.update(2L, 5L, form(full(TODAY.plusDays(1), TODAY.plusDays(1))), null));

        assertEquals(ErrorCode.INVALID_STATUS, ex.getErrorCode());
        verify(leaveRepository, never()).save(any());
    }

    // ===== Duyệt đơn =====

    @Test
    void rejectWithoutNoteRequiresReason() {
        LeaveRequest leave = teacherLeave(LeaveRequest.Status.PENDING);
        when(leaveRepository.findById(5L)).thenReturn(Optional.of(leave));
        when(accessService.requireUser(1L)).thenReturn(user(1L, Roles.ADMIN));
        when(accessService.isAdmin(1L)).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> service.review(1L, 5L, new ReviewForm("REJECT", "  ")));

        assertEquals(ErrorCode.REASON_REQUIRED, ex.getErrorCode());
        assertEquals(LeaveRequest.Status.PENDING, leave.getStatus());
    }

    @Test
    void teacherWhoIsNotHomeroomCannotReviewStudentLeave() {
        LeaveRequest leave = studentLeaveWithHomeroom(2L);
        when(leaveRepository.findById(5L)).thenReturn(Optional.of(leave));
        when(accessService.requireUser(3L)).thenReturn(user(3L, Roles.TEACHER));

        ApiException ex = assertThrows(ApiException.class, () -> service.review(3L, 5L, new ReviewForm("APPROVE", null)));

        assertEquals(ErrorCode.FORBIDDEN, ex.getErrorCode());
        verify(leaveRepository, never()).save(any());
    }

    @Test
    void homeroomTeacherApprovesStudentLeaveAndNotifiesRequester() {
        LeaveRequest leave = studentLeaveWithHomeroom(2L);
        User reviewer = user(2L, Roles.TEACHER);
        when(leaveRepository.findById(5L)).thenReturn(Optional.of(leave));
        when(accessService.requireUser(2L)).thenReturn(reviewer);

        LeaveResponse res = service.review(2L, 5L, new ReviewForm("approve", null));

        assertEquals(LeaveRequest.Status.APPROVED, res.status());
        assertSame(reviewer, leave.getReviewedBy());
        ArgumentCaptor<String> title = ArgumentCaptor.forClass(String.class);
        verify(notificationService).create(same(leave.getRequester()), title.capture(), anyString(), eq("LEAVE"), eq("/student/leave"));
        assertTrue(title.getValue().contains("được duyệt"));
        verify(auditService).log(AuditLog.LEAVE_REQUEST, 5L, "APPROVE", null);
    }

    @Test
    void requesterCannotReviewOwnLeave() {
        LeaveRequest leave = teacherLeave(LeaveRequest.Status.PENDING);

        assertFalse(service.canReview(2L, leave));
        verifyNoInteractions(accessService);
    }

    // ===== helpers =====

    static RangeDto full(LocalDate from, LocalDate to) {
        return new RangeDto(from, to, LeaveRequestRange.Session.FULL_DAY, null, null);
    }

    static LeaveForm form(RangeDto... ranges) {
        return new LeaveForm(LeaveRequest.Type.SICK, "Bị sốt", "0912345678", List.of(ranges), false);
    }

    static User user(Long id, Roles role) {
        User u = User.builder().userId(id).username("u" + id).userRoles(new ArrayList<>()).build();
        u.getUserRoles().add(UserRole.builder().user(u).role(Role.builder().name(role).build()).build());
        return u;
    }

    static LeaveRequest teacherLeave(LeaveRequest.Status status) {
        LocalDate d = TODAY.plusDays(3);
        return LeaveRequest.builder().leaveId(5L).requester(user(2L, Roles.TEACHER))
                .requesterRole(LeaveRequest.RequesterRole.TEACHER).status(status)
                .startDate(d).endDate(d).totalDays(1.0).build();
    }

    static LeaveRequest studentLeaveWithHomeroom(Long homeroomTeacherId) {
        Teacher homeroom = Teacher.builder().id(homeroomTeacherId).build();
        Classroom c = Classroom.builder().classId(1L).classroomName("10A1").homeroomTeacher(homeroom).build();
        LocalDate d = TODAY.plusDays(3);
        return LeaveRequest.builder().leaveId(5L).requester(user(11L, Roles.STUDENT))
                .requesterRole(LeaveRequest.RequesterRole.STUDENT).classroom(c).status(LeaveRequest.Status.PENDING)
                .startDate(d).endDate(d).totalDays(1.0).build();
    }
}
