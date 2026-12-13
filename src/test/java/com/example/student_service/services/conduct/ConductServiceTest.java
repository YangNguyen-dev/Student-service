package com.example.student_service.services.conduct;

import com.example.student_service.dtos.request.ConductRequest;
import com.example.student_service.entities.*;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.ConductRepository;
import com.example.student_service.repositories.SemesterRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.TeacherRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ConductServiceTest {

    @Mock ConductRepository conductRepository;
    @Mock TeacherRepository teacherRepository;
    @Mock StudentRepository studentRepository;
    @Mock SemesterRepository semesterRepository;

    @InjectMocks ConductService conductService;

    private final Teacher homeroomTeacher = Teacher.builder().id(1L).build();
    private final Classroom classroom = Classroom.builder().classId(10L).homeroomTeacher(homeroomTeacher).build();
    private final Semester semester = Semester.builder().id(2L).build();

    @Test
    void setConductRejectsInvalidRating() {
        ApiException ex = assertThrows(ApiException.class,
                () -> conductService.setConduct(1L, new ConductRequest(5L, 2L, "XUAT_SAC", null)));

        assertEquals(ErrorCode.INVALID_CONDUCT_RATING, ex.getErrorCode());
        verifyNoInteractions(teacherRepository, studentRepository, conductRepository);
    }

    @Test
    void setConductRejectsNullRating() {
        ApiException ex = assertThrows(ApiException.class,
                () -> conductService.setConduct(1L, new ConductRequest(5L, 2L, null, null)));

        assertEquals(ErrorCode.INVALID_CONDUCT_RATING, ex.getErrorCode());
    }

    @Test
    void setConductRejectsTeacherWhoIsNotHomeroomTeacher() {
        Teacher otherTeacher = Teacher.builder().id(99L).build();
        Student student = Student.builder().id(5L).classroom(classroom).build();
        when(teacherRepository.findByUser_UserId(99L)).thenReturn(Optional.of(otherTeacher));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(semester));

        ApiException ex = assertThrows(ApiException.class,
                () -> conductService.setConduct(99L, new ConductRequest(5L, 2L, "TOT", null)));

        assertEquals(ErrorCode.NOT_TEACHING_CLASS, ex.getErrorCode());
        verify(conductRepository, never()).save(any());
    }

    @Test
    void setConductRejectsStudentWithoutClass() {
        Student student = Student.builder().id(5L).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(homeroomTeacher));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(semester));

        ApiException ex = assertThrows(ApiException.class,
                () -> conductService.setConduct(1L, new ConductRequest(5L, 2L, "KHA", null)));

        assertEquals(ErrorCode.STUDENT_NO_CLASS, ex.getErrorCode());
    }

    @Test
    void setConductCreatesNewRecordForHomeroomTeacher() {
        Student student = Student.builder().id(5L).classroom(classroom).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(homeroomTeacher));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(semester));
        when(conductRepository.findByStudent_IdAndSemester_Id(5L, 2L)).thenReturn(Optional.empty());
        when(conductRepository.save(any(Conduct.class))).thenAnswer(inv -> inv.getArgument(0));

        Conduct saved = conductService.setConduct(1L, new ConductRequest(5L, 2L, "TOT", "Ngoan"));

        assertEquals("TOT", saved.getRating());
        assertEquals("Ngoan", saved.getNote());
        assertSame(student, saved.getStudent());
        assertSame(semester, saved.getSemester());
    }

    @Test
    void setConductUpdatesExistingRecordInsteadOfDuplicating() {
        Student student = Student.builder().id(5L).classroom(classroom).build();
        Conduct existing = Conduct.builder().conductId(77L).student(student).semester(semester).rating("TB").build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(homeroomTeacher));
        when(studentRepository.findById(5L)).thenReturn(Optional.of(student));
        when(semesterRepository.findById(2L)).thenReturn(Optional.of(semester));
        when(conductRepository.findByStudent_IdAndSemester_Id(5L, 2L)).thenReturn(Optional.of(existing));
        when(conductRepository.save(existing)).thenReturn(existing);

        Conduct saved = conductService.setConduct(1L, new ConductRequest(5L, 2L, "KHA", null));

        assertEquals(77L, saved.getConductId());
        assertEquals("KHA", saved.getRating());
    }

    @Test
    void listHomeroomConductUsesCurrentSemesterWhenNoneGiven() {
        Teacher teacher = Teacher.builder().id(1L).classroom(classroom).build();
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(teacher));
        when(semesterRepository.findByIsCurrentTrue()).thenReturn(Optional.of(semester));
        when(conductRepository.findByStudent_Classroom_ClassIdAndSemester_Id(10L, 2L)).thenReturn(List.of());

        conductService.listHomeroomConduct(1L, null);

        verify(conductRepository).findByStudent_Classroom_ClassIdAndSemester_Id(10L, 2L);
    }

    @Test
    void listHomeroomConductRejectsTeacherWithoutHomeroom() {
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(Teacher.builder().id(1L).build()));

        ApiException ex = assertThrows(ApiException.class, () -> conductService.listHomeroomConduct(1L, 2L));

        assertEquals(ErrorCode.CLASSROOM_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void listMyConductReturnsEmptyListWhenSemesterHasNoRecord() {
        when(conductRepository.findByStudent_IdAndSemester_Id(5L, 2L)).thenReturn(Optional.empty());

        assertTrue(conductService.listMyConduct(5L, 2L).isEmpty());
    }
}
