package com.example.student_service.services.room;

import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.ClassroomRepository;
import com.example.student_service.repositories.ScheduleRepository;
import com.example.student_service.repositories.SemesterRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Thông báo tự động khi thời khóa biểu thay đổi (chỉ học kỳ hiện tại): thêm tiết, đổi tiết/đổi GV, hủy tiết, công bố TKB.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional
public class TimetableEventService {

    public static final String TYPE = "SCHEDULE";

    StudentRepository studentRepository;
    ScheduleRepository scheduleRepository;
    ClassroomRepository classroomRepository;
    SemesterRepository semesterRepository;
    NotificationServiceImp notificationService;
    AuditService auditService;

    /** Bản chụp tiết trước khi sửa, để so sánh thay đổi. */
    public record Snapshot(Long classId, Long teacherId, User teacherUser, Long subjectId, String label, boolean current) {
        public static Snapshot of(Schedule s) {
            return new Snapshot(s.getClassroom() == null ? null : s.getClassroom().getClassId(),
                    s.getTeacher() == null ? null : s.getTeacher().getId(),
                    s.getTeacher() == null ? null : s.getTeacher().getUser(),
                    s.getSubject() == null ? null : s.getSubject().getSubjectId(),
                    RoomAvailabilityService.scheduleLabel(s), isCurrent(s));
        }
    }

    static boolean isCurrent(Schedule s) {
        return s.getSemester() != null && Boolean.TRUE.equals(s.getSemester().getIsCurrent());
    }

    public void created(Schedule s) {
        if (!isCurrent(s)) return;
        String label = RoomAvailabilityService.scheduleLabel(s);
        if (s.getTeacher() != null) {
            notificationService.create(s.getTeacher().getUser(), "Bổ sung tiết dạy", "Bạn có tiết mới: " + label, TYPE, "/teacher/schedule");
        }
        notifyStudents(s.getClassroom(), "Bổ sung tiết học", "Lớp có tiết mới: " + label);
    }

    public void updated(Snapshot before, Schedule after) {
        String newLabel = RoomAvailabilityService.scheduleLabel(after);
        boolean nowCurrent = isCurrent(after);
        if (!before.current() && !nowCurrent) return;
        if (before.label().equals(newLabel) && Objects.equals(before.teacherId(), after.getTeacher() == null ? null : after.getTeacher().getId())) {
            return;
        }
        String msg = before.label() + " → " + newLabel;
        Long newTeacherId = after.getTeacher() == null ? null : after.getTeacher().getId();
        if (before.teacherUser() != null && !Objects.equals(before.teacherId(), newTeacherId)) {
            notificationService.create(before.teacherUser(), "Thay đổi giáo viên dạy",
                    "Bạn không còn dạy tiết: " + before.label(), TYPE, "/teacher/schedule");
        }
        if (after.getTeacher() != null) {
            notificationService.create(after.getTeacher().getUser(),
                    Objects.equals(before.teacherId(), newTeacherId) ? "Thay đổi tiết dạy" : "Phân công tiết dạy mới",
                    msg, TYPE, "/teacher/schedule");
        }
        notifyStudents(after.getClassroom(), "Thay đổi thời khóa biểu", msg);
        if (before.classId() != null && after.getClassroom() != null && !before.classId().equals(after.getClassroom().getClassId())) {
            classroomRepository.findById(before.classId())
                    .ifPresent(c -> notifyStudents(c, "Thay đổi thời khóa biểu", "Hủy tiết: " + before.label()));
        }
    }

    public void deleted(Snapshot before, Classroom classroom) {
        if (!before.current()) return;
        if (before.teacherUser() != null) {
            notificationService.create(before.teacherUser(), "Hủy tiết dạy", "Tiết đã bị hủy: " + before.label(), TYPE, "/teacher/schedule");
        }
        notifyStudents(classroom, "Hủy tiết học", "Tiết đã bị hủy: " + before.label());
    }

    /** Công bố TKB của lớp trong học kỳ: báo toàn bộ HS lớp và các GV có tiết. Trả về số người nhận. */
    public int publish(Long classId, Long semesterId) {
        Classroom classroom = classroomRepository.findById(classId)
                .orElseThrow(() -> new ApiException(ErrorCode.CLASSROOM_NOT_FOUND));
        Semester semester = semesterRepository.findById(semesterId)
                .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));
        List<Schedule> schedules = scheduleRepository.findByClassroom_ClassIdAndSemester_Id(classId, semesterId);
        if (schedules.isEmpty()) throw new ApiException(ErrorCode.SCHEDULE_NOT_FOUND, "Lớp chưa có tiết nào trong học kỳ này");
        String title = "Công bố thời khóa biểu";
        String msg = "Thời khóa biểu lớp " + classroom.getClassroomName() + " " + semester.getName()
                + (semester.getAcademicYear() != null ? " " + semester.getAcademicYear().getName() : "") + " đã được công bố.";
        int count = notifyStudents(classroom, title, msg);
        Set<Long> teachers = new HashSet<>();
        for (Schedule s : schedules) {
            if (s.getTeacher() != null && teachers.add(s.getTeacher().getId())) {
                notificationService.create(s.getTeacher().getUser(), title, msg, TYPE, "/teacher/schedule");
                count++;
            }
        }
        auditService.log(AuditLog.SCHEDULE_ROOM, classId, "PUBLISH", msg);
        return count;
    }

    private int notifyStudents(Classroom classroom, String title, String message) {
        if (classroom == null) return 0;
        List<Student> students = studentRepository.findByClassroom_ClassId(classroom.getClassId());
        for (Student st : students) {
            notificationService.create(st.getUser(), title, ScheduleRoomService.truncate(message, 1000), TYPE, "/student/schedule");
        }
        return students.size();
    }
}
