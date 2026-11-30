package com.example.student_service.services.teacher;

import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

/**
 * UNIT TEST cho chức năng: GIÁO VIÊN NHẬP / CẬP NHẬT ĐIỂM HÀNG LOẠT
 * Phương thức được kiểm thử: {@link TeacherService#inputGrades(Long, Long, Long, List)}
 *
 * Công cụ: JUnit 5 (Jupiter) + Mockito + AssertJ (có sẵn trong spring-boot-starter-test).
 * Toàn bộ Repository được mock → test KHÔNG cần MySQL, KHÔNG khởi động Spring context.
 *
 * Kỹ thuật thiết kế test case: phân hoạch tương đương + kiểm thử luồng lỗi (mỗi nhánh throw trong code).
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
@DisplayName("TeacherService.inputGrades() - Nhập điểm hàng loạt")
class TeacherServiceInputGradesTest {

    // ===== Hằng số dữ liệu test =====
    private static final Long TEACHER_USER_ID = 10L;
    private static final Long CLASS_ID = 1L;
    private static final Long OTHER_CLASS_ID = 2L;
    private static final Long SEMESTER_ID = 100L;
    private static final Long CURRENT_SEMESTER_ID = 200L;
    private static final Long SUBJECT_ID = 5L;

    // ===== Mock các dependency =====
    @Mock TeacherRepository teacherRepository;
    @Mock ClassroomRepository classroomRepository;
    @Mock StudentRepository studentRepository;
    @Mock GradeRepository gradeRepository;
    @Mock UserRepository userRepository;
    @Mock SemesterRepository semesterRepository;
    @Mock ScheduleRepository scheduleRepository;

    @InjectMocks TeacherService teacherService;

    // ===== Fixture =====
    private Classroom classroom;
    private Classroom otherClassroom;
    private Subject subject;
    private Teacher teacher;
    private Semester semester;
    private Semester currentSemester;
    private Student studentA;
    private Student studentB;

    @BeforeEach
    void setUp() {
        classroom = Classroom.builder().classId(CLASS_ID).classroomName("10A1").build();
        otherClassroom = Classroom.builder().classId(OTHER_CLASS_ID).classroomName("10A2").build();
        subject = Subject.builder().subjectId(SUBJECT_ID).subjectname("Toán").build();
        semester = Semester.builder().id(SEMESTER_ID).name("Học kỳ 1").isCurrent(false).build();
        currentSemester = Semester.builder().id(CURRENT_SEMESTER_ID).name("Học kỳ 2").isCurrent(true).build();

        // Giáo viên được phân công dạy lớp 10A1 qua bảng class_subjects
        teacher = Teacher.builder().id(TEACHER_USER_ID).teacherCode("GV001").subject(subject).build();
        ClassSubjectTeacher assignment = ClassSubjectTeacher.builder()
                .id(1L).classroom(classroom).subject(subject).teacher(teacher).build();
        teacher.setClassSubjects(List.of(assignment));

        studentA = Student.builder().id(1001L).studentCode("HS001").classroom(classroom).build();
        studentB = Student.builder().id(1002L).studentCode("HS002").classroom(classroom).build();

        // Stub mặc định cho "happy path"
        when(teacherRepository.findByUser_UserId(TEACHER_USER_ID)).thenReturn(Optional.of(teacher));
        when(classroomRepository.findById(CLASS_ID)).thenReturn(Optional.of(classroom));
        when(semesterRepository.findById(SEMESTER_ID)).thenReturn(Optional.of(semester));
        when(semesterRepository.findByIsCurrentTrue()).thenReturn(Optional.of(currentSemester));
        when(studentRepository.findById(studentA.getId())).thenReturn(Optional.of(studentA));
        when(studentRepository.findById(studentB.getId())).thenReturn(Optional.of(studentB));
        when(gradeRepository.findByStudent_IdAndSubject_SubjectIdAndSemester_Id(anyLong(), anyLong(), anyLong()))
                .thenReturn(Optional.empty());
    }

    /** Tạo dữ liệu đầu vào giống request gửi từ frontend (chỉ có student.id + 4 cột điểm). */
    private Grade input(Long studentId, Double oral, Double quiz15, Double mid, Double fin) {
        Grade g = new Grade();
        g.setStudent(Student.builder().id(studentId).build());
        g.setOralScore(oral);
        g.setQuiz15Score(quiz15);
        g.setMidtermScore(mid);
        g.setFinalScore(fin);
        return g;
    }

    // =====================================================================
    // NHÓM 1: LUỒNG THÀNH CÔNG
    // =====================================================================
    @Nested
    @DisplayName("Luồng thành công")
    class SuccessCases {

        @Test
        @DisplayName("TC01 - Nhập điểm mới cho 2 HS: lưu đủ 2 bản ghi với đúng điểm, GV, môn, học kỳ")
        void shouldCreateNewGrades_whenNoExistingGrade() {
            List<Grade> inputs = List.of(
                    input(studentA.getId(), 8.0, 7.5, 9.0, 8.5),
                    input(studentB.getId(), 6.0, 5.5, 7.0, 6.5));

            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID, inputs);

            ArgumentCaptor<Grade> captor = ArgumentCaptor.forClass(Grade.class);
            verify(gradeRepository, times(2)).save(captor.capture());
            List<Grade> saved = captor.getAllValues();

            Grade first = saved.get(0);
            assertThat(first.getGradeId()).as("bản ghi mới không có id").isNull();
            assertThat(first.getStudent()).isSameAs(studentA);
            assertThat(first.getTeacher()).isSameAs(teacher);
            assertThat(first.getSubject()).isSameAs(subject);
            assertThat(first.getSemester()).isSameAs(semester);
            assertThat(first.getOralScore()).isEqualTo(8.0);
            assertThat(first.getQuiz15Score()).isEqualTo(7.5);
            assertThat(first.getMidtermScore()).isEqualTo(9.0);
            assertThat(first.getFinalScore()).isEqualTo(8.5);

            assertThat(saved.get(1).getStudent()).isSameAs(studentB);
            assertThat(saved.get(1).getFinalScore()).isEqualTo(6.5);
        }

        @Test
        @DisplayName("TC02 - HS đã có điểm môn/kỳ này: cập nhật bản ghi cũ (giữ gradeId), không tạo trùng")
        void shouldUpdateExistingGrade_whenGradeAlreadyExists() {
            Grade existing = Grade.builder().gradeId(555L).oralScore(5.0).build();
            when(gradeRepository.findByStudent_IdAndSubject_SubjectIdAndSemester_Id(
                    studentA.getId(), SUBJECT_ID, SEMESTER_ID)).thenReturn(Optional.of(existing));

            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 9.0, null, null, null)));

            ArgumentCaptor<Grade> captor = ArgumentCaptor.forClass(Grade.class);
            verify(gradeRepository).save(captor.capture());
            assertThat(captor.getValue().getGradeId()).isEqualTo(555L);
            assertThat(captor.getValue().getOralScore()).isEqualTo(9.0);
        }

        @Test
        @DisplayName("TC03 - Cho phép nhập thiếu cột điểm (null) - ví dụ đầu kỳ mới có điểm miệng")
        void shouldAllowPartialScores() {
            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 8.0, null, null, null)));

            ArgumentCaptor<Grade> captor = ArgumentCaptor.forClass(Grade.class);
            verify(gradeRepository).save(captor.capture());
            Grade g = captor.getValue();
            assertThat(g.getOralScore()).isEqualTo(8.0);
            assertThat(g.getQuiz15Score()).isNull();
            assertThat(g.getMidtermScore()).isNull();
            assertThat(g.getFinalScore()).isNull();
        }

        @Test
        @DisplayName("TC04 - Không truyền semesterId: tự động dùng học kỳ hiện tại")
        void shouldUseCurrentSemester_whenSemesterIdIsNull() {
            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, null,
                    List.of(input(studentA.getId(), 7.0, 7.0, 7.0, 7.0)));

            ArgumentCaptor<Grade> captor = ArgumentCaptor.forClass(Grade.class);
            verify(gradeRepository).save(captor.capture());
            assertThat(captor.getValue().getSemester()).isSameAs(currentSemester);
            verify(semesterRepository, never()).findById(any());
        }

        @Test
        @DisplayName("TC05 - GV chủ nhiệm (không được phân công môn) vẫn được nhập điểm cho lớp mình")
        void shouldAllowHomeroomTeacher() {
            teacher.setClassSubjects(Collections.emptyList());
            teacher.setClassroom(classroom); // là GVCN lớp 10A1

            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0)));

            verify(gradeRepository, times(1)).save(any(Grade.class));
        }

        @Test
        @DisplayName("TC06 - GV có lịch dạy lớp (qua bảng schedules) được phép nhập điểm")
        void shouldAllowTeacherWhoHasScheduleInClass() {
            teacher.setClassSubjects(null);
            Schedule schedule = new Schedule();
            schedule.setClassroom(classroom);
            teacher.setSchedules(List.of(schedule));

            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0)));

            verify(gradeRepository, times(1)).save(any(Grade.class));
        }

        @Test
        @DisplayName("TC07 - Danh sách điểm rỗng: không lưu gì, không lỗi")
        void shouldDoNothing_whenInputListIsEmpty() {
            teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID, Collections.emptyList());

            verify(gradeRepository, never()).save(any());
        }
    }

    // =====================================================================
    // NHÓM 2: LUỒNG LỖI / NGOẠI LỆ
    // =====================================================================
    @Nested
    @DisplayName("Luồng lỗi")
    class ErrorCases {

        private void assertApiError(Runnable action, ErrorCode expected) {
            assertThatThrownBy(action::run)
                    .isInstanceOf(ApiException.class)
                    .extracting(e -> ((ApiException) e).getErrorCode())
                    .isEqualTo(expected);
        }

        @Test
        @DisplayName("TC08 - Không tìm thấy giáo viên → TEACHER_NOT_FOUND")
        void shouldThrow_whenTeacherNotFound() {
            when(teacherRepository.findByUser_UserId(TEACHER_USER_ID)).thenReturn(Optional.empty());

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.TEACHER_NOT_FOUND);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC09 - Lớp không tồn tại → CLASSROOM_NOT_FOUND")
        void shouldThrow_whenClassroomNotFound() {
            when(classroomRepository.findById(CLASS_ID)).thenReturn(Optional.empty());

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.CLASSROOM_NOT_FOUND);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC10 - GV không dạy / không chủ nhiệm lớp → NOT_TEACHING_CLASS")
        void shouldThrow_whenTeacherDoesNotTeachClass() {
            when(classroomRepository.findById(OTHER_CLASS_ID)).thenReturn(Optional.of(otherClassroom));

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, OTHER_CLASS_ID, SEMESTER_ID,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.NOT_TEACHING_CLASS);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC11 - semesterId không tồn tại → SEMESTER_NOT_FOUND")
        void shouldThrow_whenSemesterNotFound() {
            when(semesterRepository.findById(999L)).thenReturn(Optional.empty());

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, 999L,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.SEMESTER_NOT_FOUND);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC12 - Không truyền semesterId và hệ thống chưa có kỳ hiện tại → NO_CURRENT_SEMESTER")
        void shouldThrow_whenNoCurrentSemester() {
            when(semesterRepository.findByIsCurrentTrue()).thenReturn(Optional.empty());

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, null,
                    List.of(input(studentA.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.NO_CURRENT_SEMESTER);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC13 - Mã học sinh không tồn tại → STUDENT_NOT_FOUND")
        void shouldThrow_whenStudentNotFound() {
            when(studentRepository.findById(9999L)).thenReturn(Optional.empty());

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(9999L, 8.0, 8.0, 8.0, 8.0))), ErrorCode.STUDENT_NOT_FOUND);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC14 - Học sinh thuộc lớp khác → STUDENT_NOT_IN_CLASS")
        void shouldThrow_whenStudentBelongsToAnotherClass() {
            Student outsider = Student.builder().id(2001L).studentCode("HS099").classroom(otherClassroom).build();
            when(studentRepository.findById(outsider.getId())).thenReturn(Optional.of(outsider));

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(outsider.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.STUDENT_NOT_IN_CLASS);
            verify(gradeRepository, never()).save(any());
        }

        @Test
        @DisplayName("TC15 - Học sinh chưa được xếp lớp → STUDENT_NOT_IN_CLASS")
        void shouldThrow_whenStudentHasNoClass() {
            Student noClass = Student.builder().id(3001L).studentCode("HS100").classroom(null).build();
            when(studentRepository.findById(noClass.getId())).thenReturn(Optional.of(noClass));

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID,
                    List.of(input(noClass.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.STUDENT_NOT_IN_CLASS);
        }

        @Test
        @DisplayName("TC16 - Lỗi ở HS thứ 2: HS thứ 1 đã được save trước đó (transaction sẽ rollback ở tầng Spring)")
        void shouldStopAtFirstInvalidStudent() {
            Student outsider = Student.builder().id(2001L).classroom(otherClassroom).build();
            when(studentRepository.findById(outsider.getId())).thenReturn(Optional.of(outsider));

            assertApiError(() -> teacherService.inputGrades(TEACHER_USER_ID, CLASS_ID, SEMESTER_ID, List.of(
                    input(studentA.getId(), 8.0, 8.0, 8.0, 8.0),
                    input(outsider.getId(), 8.0, 8.0, 8.0, 8.0),
                    input(studentB.getId(), 8.0, 8.0, 8.0, 8.0))), ErrorCode.STUDENT_NOT_IN_CLASS);

            // Chỉ HS đầu tiên được save; HS thứ 3 không bao giờ được xử lý
            verify(gradeRepository, times(1)).save(any(Grade.class));
            verify(studentRepository, never()).findById(studentB.getId());
        }
    }
}
