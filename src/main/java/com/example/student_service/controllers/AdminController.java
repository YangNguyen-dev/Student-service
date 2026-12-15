package com.example.student_service.controllers;

import com.example.student_service.api.ApiResponse;
import com.example.student_service.dtos.request.AcademicYearRequest;
import com.example.student_service.dtos.request.ClassroomRequest;
import com.example.student_service.dtos.request.ScheduleRequest;
import com.example.student_service.dtos.request.SemesterRequest;
import com.example.student_service.dtos.request.SubjectRequest;
import com.example.student_service.dtos.response.*;
import com.example.student_service.entities.User;
import com.example.student_service.mapper.UserMapper;
import com.example.student_service.entities.Schedule;
import com.example.student_service.services.admin.AdminServiceImp;
import com.example.student_service.services.room.ScheduleRoomService;
import com.example.student_service.services.room.TimetableEventService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Controller quản trị viên.
 * Quản lý: người dùng, học sinh, giáo viên, lớp, môn học, lịch học, năm học, học kỳ.
 */
@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminController {

    AdminServiceImp adminService;
    UserMapper userMapper;
    ScheduleRoomService scheduleRoomService;
    TimetableEventService timetableEventService;

    /** Map tiết TKB kèm cảnh báo phòng (sai loại phòng, vượt sức chứa, phòng ngưng). */
    private ScheduleResponse toScheduleWithWarnings(Schedule schedule) {
        ScheduleResponse r = userMapper.toScheduleResponse(schedule);
        r.setRoomWarnings(scheduleRoomService.warnings(schedule));
        return r;
    }

    // ========== QUẢN LÝ NGƯỜI DÙNG ==========

    @GetMapping("/users")
    public List<UserResponse> getAllUsers() {
        return adminService.getAllUsers().stream()
                .map(this::mapUserToResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/users/{userId}")
    public UserResponse getUserById(@PathVariable Long userId) {
        return mapUserToResponse(adminService.getUserById(userId));
    }

    @DeleteMapping("/users/{userId}")
    public ApiResponse<String> deleteUser(@PathVariable Long userId) {
        adminService.deleteUser(userId);
        return ApiResponse.<String>builder().data("Xóa user thành công").build();
    }

    @PutMapping("/users/{userId}/reset-password")
    public ApiResponse<String> resetPassword(@PathVariable Long userId) {
        adminService.resetPassword(userId);
        return ApiResponse.<String>builder().data("Reset mật khẩu thành công (mật khẩu mới: 123456)").build();
    }

    @PutMapping("/users/{userId}/ban")
    public ApiResponse<String> banUser(@PathVariable Long userId, @AuthenticationPrincipal Jwt jwt) {
        adminService.banUser(userId, Long.valueOf(jwt.getSubject()));
        return ApiResponse.<String>builder().data("Đã khóa tài khoản").build();
    }

    @PutMapping("/users/{userId}/unban")
    public ApiResponse<String> unbanUser(@PathVariable Long userId) {
        adminService.unbanUser(userId);
        return ApiResponse.<String>builder().data("Đã mở khóa tài khoản").build();
    }

    // ========== DUYỆT ĐĂNG KÝ ==========

    @GetMapping("/registrations/pending")
    public List<UserResponse> getPendingRegistrations() {
        return adminService.getPendingRegistrations().stream()
                .map(this::mapUserToResponse)
                .collect(Collectors.toList());
    }

    @PutMapping("/registrations/{userId}/approve")
    public ApiResponse<String> approveRegistration(@PathVariable Long userId) {
        adminService.approveRegistration(userId);
        return ApiResponse.<String>builder().data("Đã duyệt đăng ký").build();
    }

    @PutMapping("/registrations/{userId}/reject")
    public ApiResponse<String> rejectRegistration(@PathVariable Long userId,
                                                   @RequestBody(required = false) java.util.Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        adminService.rejectRegistration(userId, reason);
        return ApiResponse.<String>builder().data("Đã từ chối đăng ký").build();
    }

    // ========== QUẢN LÝ HỌC SINH ==========

    @GetMapping("/students")
    public List<StudentResponse> getAllStudents() {
        return adminService.getAllStudents().stream()
                .map(userMapper::toStudentResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/students/{studentId}")
    public StudentResponse getStudentById(@PathVariable Long studentId) {
        return userMapper.toStudentResponse(adminService.getStudentById(studentId));
    }

    @PutMapping("/students/{studentId}/class/{classId}")
    public ApiResponse<String> assignStudentToClass(@PathVariable Long studentId, @PathVariable Long classId) {
        adminService.assignStudentToClass(studentId, classId);
        return ApiResponse.<String>builder().data("Gán student vào lớp thành công").build();
    }

    @DeleteMapping("/students/{studentId}/class")
    public ApiResponse<String> removeStudentFromClass(@PathVariable Long studentId) {
        adminService.removeStudentFromClass(studentId);
        return ApiResponse.<String>builder().data("Xóa student khỏi lớp thành công").build();
    }

    // ========== QUẢN LÝ GIÁO VIÊN ==========

    @GetMapping("/teachers")
    public List<TeacherResponse> getAllTeachers() {
        return adminService.getAllTeachers().stream()
                .map(userMapper::toTeacherResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/teachers/{teacherId}")
    public TeacherResponse getTeacherById(@PathVariable Long teacherId) {
        return userMapper.toTeacherResponse(adminService.getTeacherById(teacherId));
    }

    @PutMapping("/teachers/{teacherId}/subject/{subjectId}")
    public ApiResponse<String> assignTeacherToSubject(@PathVariable Long teacherId, @PathVariable Long subjectId) {
        adminService.assignTeacherToSubject(teacherId, subjectId);
        return ApiResponse.<String>builder().data("Gán teacher vào môn thành công").build();
    }

    // ========== QUẢN LÝ LỚP HỌC ==========

    @GetMapping("/classrooms")
    public List<ClassroomResponse> getAllClassrooms() {
        return adminService.getAllClassrooms().stream()
                .map(userMapper::toClassroomResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/classrooms/year/{yearId}")
    public List<ClassroomResponse> getClassroomsByYear(@PathVariable Long yearId) {
        return adminService.getClassroomsByYear(yearId).stream()
                .map(userMapper::toClassroomResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/classrooms/{classId}")
    public ClassroomResponse getClassroomById(@PathVariable Long classId) {
        return userMapper.toClassroomResponse(adminService.getClassroomById(classId));
    }

    @PostMapping("/classrooms")
    public ClassroomResponse createClassroom(@RequestBody @Valid ClassroomRequest request) {
        return userMapper.toClassroomResponse(adminService.createClassroom(request));
    }

    @PutMapping("/classrooms/{classId}")
    public ClassroomResponse updateClassroom(@PathVariable Long classId, @RequestBody @Valid ClassroomRequest request) {
        return userMapper.toClassroomResponse(adminService.updateClassroom(classId, request));
    }

    @DeleteMapping("/classrooms/{classId}")
    public ApiResponse<String> deleteClassroom(@PathVariable Long classId) {
        adminService.deleteClassroom(classId);
        return ApiResponse.<String>builder().data("Xóa classroom thành công").build();
    }

    @PutMapping("/classrooms/{classId}/homeroom/{teacherId}")
    public ApiResponse<String> setHomeroomTeacher(@PathVariable Long classId, @PathVariable Long teacherId) {
        adminService.setHomeroomTeacher(classId, teacherId);
        return ApiResponse.<String>builder().data("Gán GVCN thành công").build();
    }

    @DeleteMapping("/classrooms/{classId}/homeroom")
    public ApiResponse<String> removeHomeroomTeacher(@PathVariable Long classId) {
        adminService.removeHomeroomTeacher(classId);
        return ApiResponse.<String>builder().data("Hủy GVCN thành công").build();
    }

    @PutMapping("/classrooms/{classId}/subject/{subjectId}/teacher/{teacherId}")
    public ApiResponse<String> assignSubjectTeacher(@PathVariable Long classId,
                                                     @PathVariable Long subjectId,
                                                     @PathVariable Long teacherId) {
        adminService.assignSubjectTeacher(classId, subjectId, teacherId);
        return ApiResponse.<String>builder().data("Gán GVBM thành công").build();
    }

    @DeleteMapping("/classrooms/{classId}/subject/{subjectId}/teacher")
    public ApiResponse<String> removeSubjectTeacher(@PathVariable Long classId,
                                                     @PathVariable Long subjectId) {
        adminService.removeSubjectTeacher(classId, subjectId);
        return ApiResponse.<String>builder().data("Hủy GVBM thành công").build();
    }

    // ========== QUẢN LÝ MÔN HỌC ==========

    @GetMapping("/subjects")
    public List<SubjectResponse> getAllSubjects() {
        return adminService.getAllSubjects().stream()
                .map(userMapper::toSubjectResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/subjects/{subjectId}")
    public SubjectResponse getSubjectById(@PathVariable Long subjectId) {
        return userMapper.toSubjectResponse(adminService.getSubjectById(subjectId));
    }

    @PostMapping("/subjects")
    public SubjectResponse createSubject(@RequestBody @Valid SubjectRequest request) {
        return userMapper.toSubjectResponse(adminService.createSubject(request));
    }

    @PutMapping("/subjects/{subjectId}")
    public SubjectResponse updateSubject(@PathVariable Long subjectId, @RequestBody @Valid SubjectRequest request) {
        return userMapper.toSubjectResponse(adminService.updateSubject(subjectId, request));
    }

    @DeleteMapping("/subjects/{subjectId}")
    public ApiResponse<String> deleteSubject(@PathVariable Long subjectId) {
        adminService.deleteSubject(subjectId);
        return ApiResponse.<String>builder().data("Xóa subject thành công").build();
    }

    // ========== QUẢN LÝ LỊCH HỌC ==========

    @GetMapping("/schedules")
    public List<ScheduleResponse> getAllSchedules() {
        return adminService.getAllSchedules().stream()
                .map(userMapper::toScheduleResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/schedules/class/{classId}")
    public List<ScheduleResponse> getSchedulesByClass(
            @PathVariable Long classId,
            @RequestParam(required = false) Long semesterId) {
        if (semesterId != null) {
            return adminService.getSchedulesByClassAndSemester(classId, semesterId).stream()
<<<<<<< HEAD
                    .map(userMapper::toScheduleResponse)
=======
                    .map(this::toScheduleWithWarnings)
>>>>>>> code/unittest
                    .collect(Collectors.toList());
        }
        return adminService.getSchedulesByClass(classId).stream()
                .map(this::toScheduleWithWarnings)
                .collect(Collectors.toList());
    }

    @PostMapping("/schedules")
    public ScheduleResponse createSchedule(@RequestBody @Valid ScheduleRequest request) {
        return toScheduleWithWarnings(adminService.createSchedule(request));
    }

    @PutMapping("/schedules/{scheduleId}")
    public ScheduleResponse updateSchedule(@PathVariable Long scheduleId, @RequestBody @Valid ScheduleRequest request) {
        return toScheduleWithWarnings(adminService.updateSchedule(scheduleId, request));
    }

    /** Công bố TKB lớp trong học kỳ: gửi thông báo cho HS lớp và GV có tiết. */
    @PostMapping("/schedules/publish")
    public ApiResponse<Map<String, Integer>> publishSchedule(@RequestParam Long classId, @RequestParam Long semesterId) {
        int recipients = timetableEventService.publish(classId, semesterId);
        return ApiResponse.<Map<String, Integer>>builder().message("Đã công bố thời khóa biểu")
                .data(Map.of("recipients", recipients)).build();
    }

    @DeleteMapping("/schedules/{scheduleId}")
    public ApiResponse<String> deleteSchedule(@PathVariable Long scheduleId) {
        adminService.deleteSchedule(scheduleId);
        return ApiResponse.<String>builder().data("Xóa lịch thành công").build();
    }

    // ========== QUẢN LÝ NĂM HỌC ==========

    @GetMapping("/academic-years")
    public List<AcademicYearResponse> getAllAcademicYears() {
        return adminService.getAllAcademicYears().stream()
                .map(userMapper::toAcademicYearResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/academic-years/{id}")
    public AcademicYearResponse getAcademicYearById(@PathVariable Long id) {
        return userMapper.toAcademicYearResponse(adminService.getAcademicYearById(id));
    }

    @PostMapping("/academic-years")
    public AcademicYearResponse createAcademicYear(@RequestBody @Valid AcademicYearRequest request) {
        return userMapper.toAcademicYearResponse(adminService.createAcademicYear(request));
    }

    @PutMapping("/academic-years/{id}")
    public AcademicYearResponse updateAcademicYear(@PathVariable Long id, @RequestBody @Valid AcademicYearRequest request) {
        return userMapper.toAcademicYearResponse(adminService.updateAcademicYear(id, request));
    }

    @DeleteMapping("/academic-years/{id}")
    public ApiResponse<String> deleteAcademicYear(@PathVariable Long id) {
        adminService.deleteAcademicYear(id);
        return ApiResponse.<String>builder().data("Xóa năm học thành công").build();
    }

    // ========== QUẢN LÝ HỌC KỲ ==========

    @GetMapping("/semesters")
    public List<SemesterResponse> getAllSemesters() {
        return adminService.getAllSemesters().stream()
                .map(userMapper::toSemesterResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/semesters/year/{yearId}")
    public List<SemesterResponse> getSemestersByYear(@PathVariable Long yearId) {
        return adminService.getSemestersByYear(yearId).stream()
                .map(userMapper::toSemesterResponse)
                .collect(Collectors.toList());
    }

    @GetMapping("/semesters/current")
    public SemesterResponse getCurrentSemester() {
        return userMapper.toSemesterResponse(adminService.getCurrentSemester());
    }

    @GetMapping("/semesters/{id}")
    public SemesterResponse getSemesterById(@PathVariable Long id) {
        return userMapper.toSemesterResponse(adminService.getSemesterById(id));
    }

    @PostMapping("/semesters")
    public SemesterResponse createSemester(@RequestBody @Valid SemesterRequest request) {
        return userMapper.toSemesterResponse(adminService.createSemester(request));
    }

    @PutMapping("/semesters/{id}")
    public SemesterResponse updateSemester(@PathVariable Long id, @RequestBody @Valid SemesterRequest request) {
        return userMapper.toSemesterResponse(adminService.updateSemester(id, request));
    }

    @DeleteMapping("/semesters/{id}")
    public ApiResponse<String> deleteSemester(@PathVariable Long id) {
        adminService.deleteSemester(id);
        return ApiResponse.<String>builder().data("Xóa học kỳ thành công").build();
    }

    @PutMapping("/semesters/{id}/set-current")
    public SemesterResponse setCurrentSemester(@PathVariable Long id) {
        return userMapper.toSemesterResponse(adminService.setCurrentSemester(id));
    }

    // ========== Helper ==========

    private UserResponse mapUserToResponse(User user) {
        List<String> roles = user.getUserRoles().stream()
                .map(ur -> ur.getRole().getName().name())
                .collect(Collectors.toList());

        return UserResponse.builder()
                .userId(user.getUserId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .roles(roles)
                .isBanned(user.getIsBanned())
                .status(user.getStatus())
                .requestedRole(user.getRequestedRole())
                .build();
    }
}
