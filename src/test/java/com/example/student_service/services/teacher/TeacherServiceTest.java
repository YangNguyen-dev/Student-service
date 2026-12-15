package com.example.student_service.services.teacher;

<<<<<<< HEAD
import com.example.student_service.entities.Teacher;
=======
import com.example.student_service.entities.*;
>>>>>>> code/unittest
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
<<<<<<< HEAD
=======
import org.mockito.ArgumentCaptor;
>>>>>>> code/unittest
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

<<<<<<< HEAD
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
=======
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
>>>>>>> code/unittest
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TeacherServiceTest {

    @Mock TeacherRepository teacherRepository;
    @Mock ClassroomRepository classroomRepository;
    @Mock StudentRepository studentRepository;
    @Mock GradeRepository gradeRepository;
    @Mock UserRepository userRepository;
    @Mock SemesterRepository semesterRepository;
    @Mock ScheduleRepository scheduleRepository;

    @InjectMocks TeacherService teacherService;

<<<<<<< HEAD
=======
    private final Subject math = Subject.builder().subjectId(1L).subjectname("Toán").build();
    private final Classroom class10A1 = Classroom.builder().classId(10L).classroomName("10A1").build();

    /** Giáo viên dạy Toán, được phân công dạy lớp 10A1. */
    private Teacher assignedTeacher() {
        Teacher teacher = Teacher.builder().id(1L).subject(math).build();
        teacher.setClassSubjects(List.of(ClassSubjectTeacher.builder()
                .classroom(class10A1).subject(math).teacher(teacher).build()));
        return teacher;
    }

    private static Grade gradeInput(Long studentId, double oral, double q15, double mid, double fin) {
        return Grade.builder().student(Student.builder().id(studentId).build())
                .oralScore(oral).quiz15Score(q15).midtermScore(mid).finalScore(fin).build();
    }

>>>>>>> code/unittest
    @Test
    void inputGradesRejectsTeacherWithoutSubject() {
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(Teacher.builder().build()));

        ApiException exception = assertThrows(
<<<<<<< HEAD
                ApiException.class, () -> teacherService.inputGrades(1L, 2L, 3L, java.util.List.of()));
=======
                ApiException.class, () -> teacherService.inputGrades(1L, 2L, 3L, List.of()));
>>>>>>> code/unittest

        assertEquals(ErrorCode.SUBJECT_NOT_FOUND, exception.getErrorCode());
        verifyNoInteractions(classroomRepository, studentRepository, gradeRepository, semesterRepository);
    }
<<<<<<< HEAD
=======

    @Test
    void inputGradesRejectsClassTheTeacherDoesNotTeach() {
        Teacher teacher = Teacher.builder().id(1L).subject(math).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(teacher));
        when(classroomRepository.findById(10L)).thenReturn(Optional.of(class10A1));

        ApiException ex = assertThrows(ApiException.class,
                () -> teacherService.inputGrades(1L, 10L, 2L, List.of()));

        assertEquals(ErrorCode.NOT_TEACHING_CLASS, ex.getErrorCode());
        verifyNoInteractions(gradeRepository);
    }

    @Test
    void inputGradesRejectsLockedGradeBook() {
        Semester locked = Semester.builder().id(2L).gradeLockDate(LocalDate.now().minusDays(1)).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(assignedTeacher()));
        when(classroomRepository.findById(10L)).thenReturn(Optional.of(class10A1));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(locked));

        ApiException ex = assertThrows(ApiException.class,
                () -> teacherService.inputGrades(1L, 10L, 2L, List.of(gradeInput(5L, 8, 8, 8, 8))));

        assertEquals(ErrorCode.GRADE_BOOK_LOCKED, ex.getErrorCode());
        verifyNoInteractions(gradeRepository);
    }

    @Test
    void inputGradesRejectsStudentFromAnotherClass() {
        Semester open = Semester.builder().id(2L).build();
        Student outsider = Student.builder().id(5L).classroom(Classroom.builder().classId(99L).build()).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(assignedTeacher()));
        when(classroomRepository.findById(10L)).thenReturn(Optional.of(class10A1));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(open));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(outsider));

        ApiException ex = assertThrows(ApiException.class,
                () -> teacherService.inputGrades(1L, 10L, 2L, List.of(gradeInput(5L, 8, 8, 8, 8))));

        assertEquals(ErrorCode.STUDENT_NOT_IN_CLASS, ex.getErrorCode());
        verify(gradeRepository, never()).save(any());
    }

    @Test
    void inputGradesUpdatesExistingGradeInsteadOfDuplicating() {
        Semester open = Semester.builder().id(2L).gradeLockDate(LocalDate.now().plusDays(30)).build();
        Student student = Student.builder().id(5L).classroom(class10A1).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(assignedTeacher()));
        when(classroomRepository.findById(10L)).thenReturn(Optional.of(class10A1));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(open));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student));
        when(gradeRepository.findByStudent_IdAndSubject_SubjectIdAndSemester_Id(5L, 1L, 2L))
                .thenReturn(Optional.of(Grade.builder().gradeId(123L).build()));

        teacherService.inputGrades(1L, 10L, 2L, List.of(gradeInput(5L, 7, 8, 9, 10)));

        ArgumentCaptor<Grade> saved = ArgumentCaptor.forClass(Grade.class);
        verify(gradeRepository).save(saved.capture());
        assertEquals(123L, saved.getValue().getGradeId());
        assertEquals(10.0, saved.getValue().getFinalScore());
        assertSame(math, saved.getValue().getSubject());
        assertSame(open, saved.getValue().getSemester());
    }

    @Test
    void inputGradesFallsBackToCurrentSemester() {
        Semester current = Semester.builder().id(3L).isCurrent(true).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(assignedTeacher()));
        when(classroomRepository.findById(10L)).thenReturn(Optional.of(class10A1));
        when(semesterRepository.findByIsCurrentTrue()).thenReturn(Optional.of(current));

        teacherService.inputGrades(1L, 10L, null, List.of());

        verify(semesterRepository, never()).findById(any());
    }

    @Test
    void getMyClassroomsMergesHomeroomAndAssignedClassesWithoutDuplicates() {
        Teacher teacher = assignedTeacher();
        teacher.setClassroom(class10A1); // vừa chủ nhiệm vừa dạy 10A1
        Classroom class11B2 = Classroom.builder().classId(20L).build();
        teacher.setClassSubjects(List.of(
                ClassSubjectTeacher.builder().classroom(class10A1).build(),
                ClassSubjectTeacher.builder().classroom(class11B2).build()));
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(teacher));

        List<Classroom> classes = teacherService.getMyClassrooms(1L);

        assertEquals(List.of(class10A1, class11B2), classes);
    }

    @Test
    void getHomeroomGradesRejectsTeacherWithoutHomeroom() {
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(assignedTeacher()));

        ApiException ex = assertThrows(ApiException.class, () -> teacherService.getHomeroomGrades(1L, 2L));

        assertEquals(ErrorCode.CLASSROOM_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void getStudentProfileRejectsStudentOfUnrelatedClass() {
        Student student = Student.builder().id(5L).classroom(Classroom.builder().classId(99L).build()).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(assignedTeacher()));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student));

        ApiException ex = assertThrows(ApiException.class, () -> teacherService.getStudentProfile(1L, 5L));

        assertEquals(ErrorCode.NOT_TEACHING_CLASS, ex.getErrorCode());
    }
>>>>>>> code/unittest
}
