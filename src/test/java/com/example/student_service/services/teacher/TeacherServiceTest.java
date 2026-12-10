package com.example.student_service.services.teacher;

import com.example.student_service.entities.Teacher;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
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

    @Test
    void inputGradesRejectsTeacherWithoutSubject() {
        when(teacherRepository.findByUser_UserId(1L)).thenReturn(Optional.of(Teacher.builder().build()));

        ApiException exception = assertThrows(
                ApiException.class, () -> teacherService.inputGrades(1L, 2L, 3L, java.util.List.of()));

        assertEquals(ErrorCode.SUBJECT_NOT_FOUND, exception.getErrorCode());
        verifyNoInteractions(classroomRepository, studentRepository, gradeRepository, semesterRepository);
    }
}
