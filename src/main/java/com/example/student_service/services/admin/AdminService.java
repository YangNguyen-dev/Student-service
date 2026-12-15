package com.example.student_service.services.admin;

import com.example.student_service.dtos.request.AcademicYearRequest;
import com.example.student_service.dtos.request.ClassroomRequest;
import com.example.student_service.dtos.request.ScheduleRequest;
import com.example.student_service.dtos.request.SemesterRequest;
import com.example.student_service.dtos.request.SubjectRequest;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.DataCleanupService;
import com.example.student_service.services.notification.NotificationServiceImp;
import com.example.student_service.services.room.RoomAvailabilityService;
import com.example.student_service.services.room.ScheduleRoomService;
import com.example.student_service.services.room.TimetableEventService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * Service xử lý nghiệp vụ quản trị viên.
 * Mặc định các phương thức đọc sẽ dùng readOnly = true để tối ưu Hibernate.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class AdminService implements AdminServiceImp {

    UserRepository userRepository;
    StudentRepository studentRepository;
    TeacherRepository teacherRepository;
    ClassroomRepository classroomRepository;
    SubjectRepository subjectRepository;
    ClassSubjectTeacherRepository classSubjectTeacherRepository;
    ScheduleRepository scheduleRepository;
    AcademicYearRepository academicYearRepository;
    SemesterRepository semesterRepository;
    PasswordEncoder passwordEncoder;
    GradeRepository gradeRepository;
<<<<<<< HEAD
=======
    RoleRepository roleRepository;
    NotificationServiceImp notificationService;
    NotificationRepository notificationRepository;
    ConductRepository conductRepository;
    RoomAvailabilityService roomAvailabilityService;
    ScheduleRoomService scheduleRoomService;
    TimetableEventService timetableEventService;
    DataCleanupService dataCleanupService;

    /** Chuỗi ngày rỗng/null từ form → null; tránh LocalDate.parse("") ném lỗi 500. */
    private static LocalDate parseDate(String value) {
        return value != null && !value.isBlank() ? LocalDate.parse(value.trim()) : null;
    }
>>>>>>> code/unittest

    // ===== Quản lý người dùng =====

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
    }

    @Override
    @Transactional
    public void deleteUser(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new ApiException(ErrorCode.USER_NOT_FOUND);
        }
        // Xóa dữ liệu phụ thuộc trước — bảng do Hibernate tạo không có ON DELETE CASCADE
        notificationRepository.deleteAllForUser(userId);
        dataCleanupService.beforeDeleteUser(userId);
        studentRepository.findByUser_UserId(userId).ifPresent(student -> {
            conductRepository.deleteAllForStudent(student.getId());
            studentRepository.delete(student);
        });
        teacherRepository.findByUser_UserId(userId).ifPresent(teacherRepository::delete);
        userRepository.deleteById(userId);
    }

    @Override
    @Transactional
    public void resetPassword(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        user.setPasswordHash(passwordEncoder.encode("123456"));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void banUser(Long userId, Long actorUserId) {
        if (userId.equals(actorUserId)) {
            throw new ApiException(ErrorCode.CANNOT_BAN_SELF);
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        // Không cho khóa quản trị viên — tránh tình trạng không còn ai mở khóa được
        boolean isAdmin = user.getUserRoles().stream()
                .anyMatch(ur -> ur.getRole() != null && ur.getRole().getName() == Roles.ADMIN);
        if (isAdmin) {
            throw new ApiException(ErrorCode.CANNOT_BAN_ADMIN);
        }
        user.setIsBanned(true);
        userRepository.save(user);
        notificationService.create(user, "Tài khoản bị khóa",
                "Tài khoản của bạn đã bị quản trị viên khóa. Liên hệ bộ phận hỗ trợ để biết thêm chi tiết.",
                "ACCOUNT_BANNED", null);
    }

    @Override
    @Transactional
    public void unbanUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        user.setIsBanned(false);
        userRepository.save(user);
        notificationService.create(user, "Tài khoản được mở khóa",
                "Tài khoản của bạn đã được mở khóa và có thể sử dụng lại.",
                "ACCOUNT_UNBANNED", null);
    }

    // ===== Duyệt đăng ký =====

    @Override
    public List<User> getPendingRegistrations() {
        return userRepository.findByStatus("PENDING");
    }

    @Override
    @Transactional
    public void approveRegistration(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        if (!"PENDING".equals(user.getStatus())) {
            throw new ApiException(ErrorCode.REGISTRATION_ALREADY_PROCESSED);
        }

        Roles roleName;
        try {
            roleName = Roles.valueOf(user.getRequestedRole() == null ? "STUDENT" : user.getRequestedRole());
        } catch (IllegalArgumentException e) {
            roleName = Roles.STUDENT;
        }

        final Roles finalRole = roleName;
        Role role = roleRepository.findByName(finalRole)
                .orElseGet(() -> roleRepository.save(Role.builder().name(finalRole).build()));

        UserRole userRole = UserRole.builder().user(user).role(role).build();
        user.getUserRoles().add(userRole);
        user.setStatus("APPROVED");
        userRepository.save(user);

        // Tạo bản ghi Student / Teacher tương ứng
        if (finalRole == Roles.STUDENT && studentRepository.findByUser_UserId(userId).isEmpty()) {
            studentRepository.save(Student.builder()
                    .user(user)
                    .studentCode("STU" + user.getUserId())
                    .build());
        } else if (finalRole == Roles.TEACHER && teacherRepository.findByUser_UserId(userId).isEmpty()) {
            teacherRepository.save(Teacher.builder()
                    .user(user)
                    .teacherCode("TCH" + user.getUserId())
                    .build());
        }

        notificationService.create(user, "Tài khoản được duyệt",
                "Chúc mừng! Đăng ký của bạn đã được duyệt. Bạn có thể đăng nhập ngay.",
                "REGISTER_APPROVED", "/dashboard");
    }

    @Override
    @Transactional
    public void rejectRegistration(Long userId, String reason) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        if (!"PENDING".equals(user.getStatus())) {
            throw new ApiException(ErrorCode.REGISTRATION_ALREADY_PROCESSED);
        }
        String trimmed = reason != null && !reason.isBlank() ? reason.trim() : null;
        if (trimmed != null && trimmed.length() > 500) trimmed = trimmed.substring(0, 500);
        user.setStatus("REJECTED");
        // Lưu lý do trên user: người bị từ chối không đăng nhập được để đọc thông báo,
        // nên lý do được trả về trong lỗi đăng nhập (xem AuthenticationService.assertCanSignIn)
        user.setRejectionReason(trimmed);
        userRepository.save(user);
        notificationService.create(user, "Đăng ký bị từ chối",
                trimmed != null ? trimmed : "Đăng ký của bạn đã bị từ chối.",
                "REGISTER_REJECTED", null);
    }

    // ===== Quản lý học sinh =====

    @Override
    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    @Override
    public Student getStudentById(Long studentId) {
        return studentRepository.findById(studentId)
                .orElseThrow(() -> new ApiException(ErrorCode.STUDENT_NOT_FOUND));
    }

    @Override
    @Transactional
    public void assignStudentToClass(Long studentId, Long classId) {
        Student student = getStudentById(studentId);
        Classroom classroom = getClassroomById(classId);
        student.setClassroom(classroom);
        studentRepository.save(student);
    }

    @Override
    @Transactional
    public void removeStudentFromClass(Long studentId) {
        Student student = getStudentById(studentId);
        student.setClassroom(null);
        studentRepository.save(student);
    }

    // ===== Quản lý giáo viên =====

    @Override
    public List<Teacher> getAllTeachers() {
        return teacherRepository.findAll();
    }

    @Override
    public Teacher getTeacherById(Long teacherId) {
        return teacherRepository.findById(teacherId)
                .orElseThrow(() -> new ApiException(ErrorCode.TEACHER_NOT_FOUND));
    }

    @Override
    @Transactional
    public void assignTeacherToSubject(Long teacherId, Long subjectId) {
        Teacher teacher = getTeacherById(teacherId);
        Subject subject = getSubjectById(subjectId);
        teacher.setSubject(subject);
        teacherRepository.save(teacher);
    }

    // ===== Quản lý lớp học =====

    @Override
    public List<Classroom> getAllClassrooms() {
        return classroomRepository.findAll();
    }

    @Override
    public List<Classroom> getClassroomsByYear(Long academicYearId) {
        return classroomRepository.findByAcademicYear_Id(academicYearId);
    }

    @Override
    public Classroom getClassroomById(Long classId) {
        return classroomRepository.findById(classId)
                .orElseThrow(() -> new ApiException(ErrorCode.CLASSROOM_NOT_FOUND));
    }

    @Override
    @Transactional
    public Classroom createClassroom(ClassroomRequest request) {
        // Resolve năm học
        AcademicYear academicYear = null;
        if (request.getAcademicYearId() != null) {
            academicYear = academicYearRepository.findById(request.getAcademicYearId())
                    .orElseThrow(() -> new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND));
        }
        // Check unique (classroom_name, academic_year_id)
        Long yearId = academicYear != null ? academicYear.getId() : null;
        if (yearId != null && classroomRepository.findByClassroomNameAndAcademicYear_Id(request.getClassroomName(), yearId).isPresent()) {
            throw new ApiException(ErrorCode.CLASSROOM_EXISTS);
        }
        Classroom classroom = Classroom.builder()
                .classroomName(request.getClassroomName())
                .maxStudents(request.getMaxStudents())
                .academicYear(academicYear)
                .build();
        return classroomRepository.save(classroom);
    }

    @Override
    @Transactional
    public Classroom updateClassroom(Long classId, ClassroomRequest request) {
        Classroom classroom = getClassroomById(classId);
        AcademicYear academicYear = null;
        if (request.getAcademicYearId() != null) {
            academicYear = academicYearRepository.findById(request.getAcademicYearId())
                    .orElseThrow(() -> new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND));
        }
        // Check unique (classroom_name, academic_year_id) — exclude self
        Long yearId = academicYear != null ? academicYear.getId() : null;
        if (yearId != null) {
            classroomRepository.findByClassroomNameAndAcademicYear_Id(request.getClassroomName(), yearId)
                    .ifPresent(existing -> {
                        if (!existing.getClassId().equals(classId)) {
                            throw new ApiException(ErrorCode.CLASSROOM_EXISTS);
                        }
                    });
        }
        classroom.setClassroomName(request.getClassroomName());
        classroom.setMaxStudents(request.getMaxStudents());
        classroom.setAcademicYear(academicYear);
        return classroomRepository.save(classroom);
    }

    @Override
    @Transactional
    public void deleteClassroom(Long classId) {
        if (!classroomRepository.existsById(classId)) {
            throw new ApiException(ErrorCode.CLASSROOM_NOT_FOUND);
        }
        dataCleanupService.beforeDeleteClassroom(classId);
        classroomRepository.deleteById(classId);
    }

    @Override
    @Transactional
    public void setHomeroomTeacher(Long classId, Long teacherId) {
        Classroom classroom = getClassroomById(classId);
        Teacher teacher = getTeacherById(teacherId);
        classroom.setHomeroomTeacher(teacher);
        classroomRepository.save(classroom);
    }

    @Override
    @Transactional
    public void removeHomeroomTeacher(Long classId) {
        Classroom classroom = getClassroomById(classId);
        classroom.setHomeroomTeacher(null);
        classroomRepository.save(classroom);
    }

    @Override
    @Transactional
    public void assignSubjectTeacher(Long classId, Long subjectId, Long teacherId) {
        Classroom classroom = getClassroomById(classId);
        Subject subject = getSubjectById(subjectId);
        Teacher teacher = getTeacherById(teacherId);

        ClassSubjectTeacher cst = classSubjectTeacherRepository
                .findByClassroom_ClassIdAndSubject_SubjectId(classId, subjectId)
                .orElse(ClassSubjectTeacher.builder()
                        .classroom(classroom)
                        .subject(subject)
                        .build());

        cst.setTeacher(teacher);
        classSubjectTeacherRepository.save(cst);
    }

    @Override
    @Transactional
    public void removeSubjectTeacher(Long classId, Long subjectId) {
        ClassSubjectTeacher cst = classSubjectTeacherRepository
                .findByClassroom_ClassIdAndSubject_SubjectId(classId, subjectId)
                .orElseThrow(() -> new ApiException(ErrorCode.SUBJECT_NOT_FOUND));
        cst.setTeacher(null);
        classSubjectTeacherRepository.save(cst);
    }

    // ===== Quản lý môn học =====

    @Override
    public List<Subject> getAllSubjects() {
        return subjectRepository.findAll();
    }

    @Override
    public Subject getSubjectById(Long subjectId) {
        return subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ApiException(ErrorCode.SUBJECT_NOT_FOUND));
    }

    @Override
    @Transactional
    public Subject createSubject(SubjectRequest request) {
        if (subjectRepository.findBySubjectname(request.getSubjectName()).isPresent()) {
            throw new ApiException(ErrorCode.SUBJECT_EXISTS);
        }
        Subject subject = Subject.builder()
                .subjectname(request.getSubjectName())
                .description(request.getDescription())
                .requiredRoomType(request.getRequiredRoomType())
                .build();
        return subjectRepository.save(subject);
    }

    @Override
    @Transactional
    public Subject updateSubject(Long subjectId, SubjectRequest request) {
        Subject subject = getSubjectById(subjectId);
        subject.setSubjectname(request.getSubjectName());
        subject.setDescription(request.getDescription());
        subject.setRequiredRoomType(request.getRequiredRoomType());
        return subjectRepository.save(subject);
    }

    @Override
    @Transactional
    public void deleteSubject(Long subjectId) {
        if (!subjectRepository.existsById(subjectId)) {
            throw new ApiException(ErrorCode.SUBJECT_NOT_FOUND);
        }
        subjectRepository.deleteById(subjectId);
    }

    // ===== Quản lý lịch học =====

    @Override
    public List<Schedule> getAllSchedules() {
        return scheduleRepository.findAll();
    }

    @Override
    public List<Schedule> getSchedulesByClass(Long classId) {
        return scheduleRepository.findByClassroom_ClassId(classId);
    }

    @Override
    public List<Schedule> getSchedulesByClassAndSemester(Long classId, Long semesterId) {
        return scheduleRepository.findByClassroom_ClassIdAndSemester_Id(classId, semesterId);
    }

    @Override
    @Transactional
    public Schedule createSchedule(ScheduleRequest request) {
        Classroom classroom = classroomRepository.findById(request.getClassId())
                .orElseThrow(() -> new ApiException(ErrorCode.CLASSROOM_NOT_FOUND));

        // Teacher có thể null (tiết Chào cờ không cần GV)
        Teacher teacher = null;
        if (request.getTeacherId() != null) {
            teacher = teacherRepository.findById(request.getTeacherId())
                    .orElseThrow(() -> new ApiException(ErrorCode.TEACHER_NOT_FOUND));
        }

        // Semester: bắt buộc phải có
        Semester semester = null;
        if (request.getSemesterId() != null) {
            semester = semesterRepository.findById(request.getSemesterId())
                    .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));
        } else {
            // Dùng kỳ hiện tại nếu không truyền
            semester = semesterRepository.findByIsCurrentTrue()
                    .orElseThrow(() -> new ApiException(ErrorCode.NO_CURRENT_SEMESTER));
        }

        com.example.student_service.enums.Day day = com.example.student_service.enums.Day.valueOf(request.getDay());
        Integer period = request.getPeriod();

        // Kiểm tra trùng lịch lớp theo kỳ
        scheduleRepository.findByClassroom_ClassIdAndDayAndPeriodAndSemester_Id(request.getClassId(), day, period, semester.getId())
                .ifPresent(s -> { throw new ApiException(ErrorCode.SCHEDULE_CLASS_CONFLICT); });

        // Kiểm tra trùng lịch giáo viên theo kỳ (chỉ khi có GV)
        if (request.getTeacherId() != null) {
            scheduleRepository.findByTeacher_IdAndDayAndPeriodAndSemester_Id(request.getTeacherId(), day, period, semester.getId())
                    .ifPresent(s -> { throw new ApiException(ErrorCode.SCHEDULE_TEACHER_CONFLICT); });
        }

        // Môn có thể null (tiết Sinh hoạt lớp / Chào cờ)
        Subject subject = null;
        if (request.getSubjectId() != null) {
            subject = subjectRepository.findById(request.getSubjectId())
                    .orElseThrow(() -> new ApiException(ErrorCode.SUBJECT_NOT_FOUND));
        }

        Schedule schedule = new Schedule();
        schedule.setDay(day);
        schedule.setPeriod(period);
        schedule.setClassroom(classroom);
        schedule.setSubject(subject);
        schedule.setTeacher(teacher);
        schedule.setScheduleType(request.getScheduleType());
        schedule.setSemester(semester);
<<<<<<< HEAD
        return scheduleRepository.save(schedule);
=======

        // Phòng học (tùy chọn): chặn phòng ngưng sử dụng / trùng phòng
        Room room = request.getRoomId() == null ? null : roomAvailabilityService.requireRoom(request.getRoomId());
        scheduleRoomService.validateRoomForSlot(schedule, room, true);
        schedule.setRoom(room);
        Schedule saved = scheduleRepository.save(schedule);
        scheduleRoomService.recordHistory(saved, null, room, TimetableRoomHistory.Source.ASSIGN, null);
        timetableEventService.created(saved);
        return saved;
>>>>>>> code/unittest
    }

    @Override
    @Transactional
    public Schedule updateSchedule(Long scheduleId, ScheduleRequest request) {
        Schedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new ApiException(ErrorCode.SCHEDULE_NOT_FOUND));
        TimetableEventService.Snapshot before = TimetableEventService.Snapshot.of(schedule);
        Room oldRoom = schedule.getRoom();
        Classroom classroom = classroomRepository.findById(request.getClassId())
                .orElseThrow(() -> new ApiException(ErrorCode.CLASSROOM_NOT_FOUND));

        // Teacher có thể null (tiết Chào cờ không cần GV)
        Teacher teacher = null;
        if (request.getTeacherId() != null) {
            teacher = teacherRepository.findById(request.getTeacherId())
                    .orElseThrow(() -> new ApiException(ErrorCode.TEACHER_NOT_FOUND));
        }

        // Semester
        Semester semester = null;
        if (request.getSemesterId() != null) {
            semester = semesterRepository.findById(request.getSemesterId())
                    .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));
        } else {
            semester = semesterRepository.findByIsCurrentTrue()
                    .orElseThrow(() -> new ApiException(ErrorCode.NO_CURRENT_SEMESTER));
        }

        com.example.student_service.enums.Day day = com.example.student_service.enums.Day.valueOf(request.getDay());
        Integer period = request.getPeriod();

        // Kiểm tra trùng lịch lớp theo kỳ (bỏ qua chính nó)
        scheduleRepository.findByClassroom_ClassIdAndDayAndPeriodAndSemester_Id(request.getClassId(), day, period, semester.getId())
                .ifPresent(s -> { if (!s.getScheduleId().equals(scheduleId)) throw new ApiException(ErrorCode.SCHEDULE_CLASS_CONFLICT); });

        // Kiểm tra trùng lịch giáo viên theo kỳ (bỏ qua chính nó, chỉ khi có GV)
        if (request.getTeacherId() != null) {
            scheduleRepository.findByTeacher_IdAndDayAndPeriodAndSemester_Id(request.getTeacherId(), day, period, semester.getId())
                    .ifPresent(s -> { if (!s.getScheduleId().equals(scheduleId)) throw new ApiException(ErrorCode.SCHEDULE_TEACHER_CONFLICT); });
        }

        Subject subject = null;
        if (request.getSubjectId() != null) {
            subject = subjectRepository.findById(request.getSubjectId())
                    .orElseThrow(() -> new ApiException(ErrorCode.SUBJECT_NOT_FOUND));
        }

        schedule.setDay(day);
        schedule.setPeriod(period);
        schedule.setClassroom(classroom);
        schedule.setSubject(subject);
        schedule.setTeacher(teacher);
        schedule.setScheduleType(request.getScheduleType());
        schedule.setSemester(semester);
<<<<<<< HEAD
        return scheduleRepository.save(schedule);
=======

        // Phòng: đổi phòng đã có cần lý do; giữ nguyên phòng thì vẫn kiểm tra trùng ở vị trí tiết mới
        Room newRoom = request.getRoomId() == null ? null : roomAvailabilityService.requireRoom(request.getRoomId());
        boolean roomChanged = !java.util.Objects.equals(oldRoom == null ? null : oldRoom.getRoomId(),
                newRoom == null ? null : newRoom.getRoomId());
        String reason = request.getRoomChangeReason();
        if (roomChanged && oldRoom != null && newRoom != null && (reason == null || reason.isBlank())) {
            throw new ApiException(ErrorCode.REASON_REQUIRED, "Nhập lý do đổi phòng");
        }
        scheduleRoomService.validateRoomForSlot(schedule, newRoom, roomChanged);
        schedule.setRoom(newRoom);
        Schedule saved = scheduleRepository.save(schedule);
        if (roomChanged) {
            scheduleRoomService.recordHistory(saved, oldRoom, newRoom,
                    oldRoom == null || newRoom == null ? TimetableRoomHistory.Source.ASSIGN : TimetableRoomHistory.Source.DIRECT_CHANGE,
                    reason);
        }
        timetableEventService.updated(before, saved);
        return saved;
>>>>>>> code/unittest
    }

    @Override
    @Transactional
    public void deleteSchedule(Long scheduleId) {
        Schedule schedule = scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new ApiException(ErrorCode.SCHEDULE_NOT_FOUND));
        TimetableEventService.Snapshot before = TimetableEventService.Snapshot.of(schedule);
        Classroom classroom = schedule.getClassroom();
        dataCleanupService.beforeDeleteSchedule(scheduleId);
        scheduleRepository.delete(schedule);
        timetableEventService.deleted(before, classroom);
    }

    // ===== Quản lý năm học =====

    @Override
    public List<AcademicYear> getAllAcademicYears() {
        return academicYearRepository.findAll();
    }

    @Override
    public AcademicYear getAcademicYearById(Long id) {
        return academicYearRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND));
    }

    @Override
    @Transactional
    public AcademicYear createAcademicYear(AcademicYearRequest request) {
        if (academicYearRepository.findByName(request.getName()).isPresent()) {
            throw new ApiException(ErrorCode.ACADEMIC_YEAR_EXISTS);
        }
        LocalDate startDate = parseDate(request.getStartDate());
        LocalDate endDate = parseDate(request.getEndDate());

        AcademicYear ay = AcademicYear.builder()
                .name(request.getName())
                .startDate(startDate)
                .endDate(endDate)
                .build();
        ay = academicYearRepository.save(ay);

        // Tự động tạo 2 học kỳ cho năm học mới
        // HK1: từ ngày bắt đầu năm → 15/01 năm sau
        // HK2: từ 16/01 năm sau → ngày kết thúc năm
        LocalDate sem1Start = startDate;
        LocalDate sem1End = startDate != null ? LocalDate.of(startDate.getYear() + 1, 1, 15) : null;
        LocalDate sem2Start = sem1End != null ? sem1End.plusDays(1) : null;
        LocalDate sem2End = endDate;

        Semester sem1 = Semester.builder()
                .name("Học kỳ 1")
                .academicYear(ay)
                .startDate(sem1Start)
                .endDate(sem1End)
                .isCurrent(false)
                .build();
        semesterRepository.save(sem1);

        Semester sem2 = Semester.builder()
                .name("Học kỳ 2")
                .academicYear(ay)
                .startDate(sem2Start)
                .endDate(sem2End)
                .isCurrent(false)
                .build();
        semesterRepository.save(sem2);

        return ay;
    }

    @Override
    @Transactional
    public AcademicYear updateAcademicYear(Long id, AcademicYearRequest request) {
        AcademicYear ay = getAcademicYearById(id);
        ay.setName(request.getName());
        ay.setStartDate(parseDate(request.getStartDate()));
        ay.setEndDate(parseDate(request.getEndDate()));
        return academicYearRepository.save(ay);
    }

    @Override
    @Transactional
    public void deleteAcademicYear(Long id) {
        if (!academicYearRepository.existsById(id)) {
            throw new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND);
        }
        dataCleanupService.beforeDeleteAcademicYear(id);
        academicYearRepository.deleteById(id);
    }

    // ===== Quản lý học kỳ =====

    @Override
    public List<Semester> getAllSemesters() {
        return semesterRepository.findAll();
    }

    @Override
    public List<Semester> getSemestersByYear(Long academicYearId) {
        return semesterRepository.findByAcademicYear_Id(academicYearId);
    }

    @Override
    public Semester getSemesterById(Long id) {
        return semesterRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));
    }

    @Override
    @Transactional
    public Semester createSemester(SemesterRequest request) {
        AcademicYear ay = getAcademicYearById(request.getAcademicYearId());
        if (semesterRepository.findByNameAndAcademicYear_Id(request.getName(), request.getAcademicYearId()).isPresent()) {
            throw new ApiException(ErrorCode.SEMESTER_EXISTS);
        }
        Semester semester = Semester.builder()
                .name(request.getName())
                .academicYear(ay)
                .startDate(parseDate(request.getStartDate()))
                .endDate(parseDate(request.getEndDate()))
                .gradeLockDate(parseDate(request.getGradeLockDate()))
                .isCurrent(false)
                .build();
        return semesterRepository.save(semester);
    }

    @Override
    @Transactional
    public Semester updateSemester(Long id, SemesterRequest request) {
        Semester semester = getSemesterById(id);
        AcademicYear ay = getAcademicYearById(request.getAcademicYearId());
        semesterRepository.findByNameAndAcademicYear_Id(request.getName(), request.getAcademicYearId())
                .ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new ApiException(ErrorCode.SEMESTER_EXISTS);
                    }
                });
        semester.setName(request.getName());
        semester.setAcademicYear(ay);
        semester.setStartDate(parseDate(request.getStartDate()));
        semester.setEndDate(parseDate(request.getEndDate()));
        semester.setGradeLockDate(parseDate(request.getGradeLockDate()));
        return semesterRepository.save(semester);
    }

    @Override
    @Transactional
    public void deleteSemester(Long id) {
        if (!semesterRepository.existsById(id)) {
            throw new ApiException(ErrorCode.SEMESTER_NOT_FOUND);
        }
        semesterRepository.deleteById(id);
    }

    @Override
    @Transactional
    public Semester setCurrentSemester(Long id) {
        Semester semester = getSemesterById(id);
        semesterRepository.clearAllCurrent();
        semester.setIsCurrent(true);
        return semesterRepository.save(semester);
    }

    @Override
    public Semester getCurrentSemester() {
        return semesterRepository.findByIsCurrentTrue()
                .orElseThrow(() -> new ApiException(ErrorCode.NO_CURRENT_SEMESTER));
    }

    // ===== Quản lý năm học =====

    @Override
    public List<AcademicYear> getAllAcademicYears() {
        return academicYearRepository.findAll();
    }

    @Override
    public AcademicYear getAcademicYearById(Long id) {
        return academicYearRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND));
    }

    @Override
    @Transactional
    public AcademicYear createAcademicYear(AcademicYearRequest request) {
        if (academicYearRepository.findByName(request.getName()).isPresent()) {
            throw new ApiException(ErrorCode.ACADEMIC_YEAR_EXISTS);
        }
        LocalDate startDate = request.getStartDate() != null ? LocalDate.parse(request.getStartDate()) : null;
        LocalDate endDate = request.getEndDate() != null ? LocalDate.parse(request.getEndDate()) : null;

        AcademicYear ay = AcademicYear.builder()
                .name(request.getName())
                .startDate(startDate)
                .endDate(endDate)
                .build();
        ay = academicYearRepository.save(ay);

        // Tự động tạo 2 học kỳ cho năm học mới
        // HK1: từ ngày bắt đầu năm → 15/01 năm sau
        // HK2: từ 16/01 năm sau → ngày kết thúc năm
        LocalDate sem1Start = startDate;
        LocalDate sem1End = startDate != null ? LocalDate.of(startDate.getYear() + 1, 1, 15) : null;
        LocalDate sem2Start = sem1End != null ? sem1End.plusDays(1) : null;
        LocalDate sem2End = endDate;

        Semester sem1 = Semester.builder()
                .name("Học kỳ 1")
                .academicYear(ay)
                .startDate(sem1Start)
                .endDate(sem1End)
                .isCurrent(false)
                .build();
        semesterRepository.save(sem1);

        Semester sem2 = Semester.builder()
                .name("Học kỳ 2")
                .academicYear(ay)
                .startDate(sem2Start)
                .endDate(sem2End)
                .isCurrent(false)
                .build();
        semesterRepository.save(sem2);

        return ay;
    }

    @Override
    @Transactional
    public AcademicYear updateAcademicYear(Long id, AcademicYearRequest request) {
        AcademicYear ay = getAcademicYearById(id);
        ay.setName(request.getName());
        ay.setStartDate(request.getStartDate() != null ? LocalDate.parse(request.getStartDate()) : null);
        ay.setEndDate(request.getEndDate() != null ? LocalDate.parse(request.getEndDate()) : null);
        return academicYearRepository.save(ay);
    }

    @Override
    @Transactional
    public void deleteAcademicYear(Long id) {
        if (!academicYearRepository.existsById(id)) {
            throw new ApiException(ErrorCode.ACADEMIC_YEAR_NOT_FOUND);
        }
        academicYearRepository.deleteById(id);
    }

    // ===== Quản lý học kỳ =====

    @Override
    public List<Semester> getAllSemesters() {
        return semesterRepository.findAll();
    }

    @Override
    public List<Semester> getSemestersByYear(Long academicYearId) {
        return semesterRepository.findByAcademicYear_Id(academicYearId);
    }

    @Override
    public Semester getSemesterById(Long id) {
        return semesterRepository.findById(id)
                .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));
    }

    @Override
    @Transactional
    public Semester createSemester(SemesterRequest request) {
        AcademicYear ay = getAcademicYearById(request.getAcademicYearId());
        if (semesterRepository.findByNameAndAcademicYear_Id(request.getName(), request.getAcademicYearId()).isPresent()) {
            throw new ApiException(ErrorCode.SEMESTER_EXISTS);
        }
        Semester semester = Semester.builder()
                .name(request.getName())
                .academicYear(ay)
                .startDate(request.getStartDate() != null ? LocalDate.parse(request.getStartDate()) : null)
                .endDate(request.getEndDate() != null ? LocalDate.parse(request.getEndDate()) : null)
                .isCurrent(false)
                .build();
        return semesterRepository.save(semester);
    }

    @Override
    @Transactional
    public Semester updateSemester(Long id, SemesterRequest request) {
        Semester semester = getSemesterById(id);
        AcademicYear ay = getAcademicYearById(request.getAcademicYearId());
<<<<<<< HEAD
=======
        semesterRepository.findByNameAndAcademicYear_Id(request.getName(), request.getAcademicYearId())
                .ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new ApiException(ErrorCode.SEMESTER_EXISTS);
                    }
                });
>>>>>>> bd547ef (unittest)
        semester.setName(request.getName());
        semester.setAcademicYear(ay);
        semester.setStartDate(request.getStartDate() != null ? LocalDate.parse(request.getStartDate()) : null);
        semester.setEndDate(request.getEndDate() != null ? LocalDate.parse(request.getEndDate()) : null);
        return semesterRepository.save(semester);
    }

    @Override
    @Transactional
    public void deleteSemester(Long id) {
        if (!semesterRepository.existsById(id)) {
            throw new ApiException(ErrorCode.SEMESTER_NOT_FOUND);
        }
        semesterRepository.deleteById(id);
    }

    @Override
    @Transactional
    public Semester setCurrentSemester(Long id) {
        Semester semester = getSemesterById(id);
        semesterRepository.clearAllCurrent();
        semester.setIsCurrent(true);
        return semesterRepository.save(semester);
    }

    @Override
    public Semester getCurrentSemester() {
        return semesterRepository.findByIsCurrentTrue()
                .orElseThrow(() -> new ApiException(ErrorCode.NO_CURRENT_SEMESTER));
    }
}
