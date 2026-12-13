package com.example.student_service.services.student;

import com.example.student_service.dtos.request.ProfileUpdateRequest;
import com.example.student_service.entities.Classroom;
import com.example.student_service.entities.Semester;
import com.example.student_service.entities.Student;
import com.example.student_service.entities.User;
import com.example.student_service.enums.Gender;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock StudentRepository studentRepository;
    @Mock GradeRepository gradeRepository;
    @Mock ScheduleRepository scheduleRepository;
    @Mock UserRepository userRepository;
    @Mock SemesterRepository semesterRepository;

    @InjectMocks StudentService studentService;

    @Test
    void getProfileRejectsUnknownStudent() {
        when(studentRepository.findByUser_UserId(1L)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> studentService.getProfile(1L));

        assertEquals(ErrorCode.STUDENT_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void updateProfileChangesOnlyProvidedFields() {
        User user = User.builder().userId(1L).fullName("Cũ").email("old@sms.edu.vn").build();
        Student student = Student.builder().id(1L).user(user).gender(Gender.MALE).build();
        when(studentRepository.findByUser_UserId(1L)).thenReturn(Optional.of(student));
        when(studentRepository.save(student)).thenReturn(student);
        ProfileUpdateRequest request = new ProfileUpdateRequest();
        request.setFullName("Mới");
        request.setDateOfBirth(LocalDate.of(2009, 5, 1));

        studentService.updateProfile(1L, request);

        assertEquals("Mới", user.getFullName());
        assertEquals("old@sms.edu.vn", user.getEmail());
        assertEquals(LocalDate.of(2009, 5, 1), student.getDateOfBirth());
        assertEquals(Gender.MALE, student.getGender());
        verify(userRepository).save(user);
    }

    @Test
    void getGradesUsesCurrentSemesterWhenNoneGiven() {
        when(studentRepository.findByUser_UserId(1L)).thenReturn(Optional.of(Student.builder().id(1L).build()));
        when(semesterRepository.findByIsCurrentTrue()).thenReturn(Optional.of(Semester.builder().id(2L).build()));
        when(gradeRepository.findByStudent_IdAndSemester_Id(1L, 2L)).thenReturn(List.of());

        studentService.getGrades(1L, null);

        verify(gradeRepository).findByStudent_IdAndSemester_Id(1L, 2L);
        verify(gradeRepository, never()).findByStudent_Id(anyLong());
    }

    @Test
    void getGradesReturnsAllSemestersWhenNoCurrentSemester() {
        when(studentRepository.findByUser_UserId(1L)).thenReturn(Optional.of(Student.builder().id(1L).build()));
        when(semesterRepository.findByIsCurrentTrue()).thenReturn(Optional.empty());
        when(gradeRepository.findByStudent_Id(1L)).thenReturn(List.of());

        studentService.getGrades(1L, null);

        verify(gradeRepository).findByStudent_Id(1L);
    }

    @Test
    void getScheduleRejectsStudentWithoutClass() {
        when(studentRepository.findByUser_UserId(1L)).thenReturn(Optional.of(Student.builder().id(1L).build()));

        ApiException ex = assertThrows(ApiException.class, () -> studentService.getSchedule(1L, 2L));

        assertEquals(ErrorCode.STUDENT_NO_CLASS, ex.getErrorCode());
        verifyNoInteractions(scheduleRepository);
    }

    @Test
    void getScheduleFiltersByClassAndSemester() {
        Classroom classroom = Classroom.builder().classId(10L).build();
        when(studentRepository.findByUser_UserId(1L))
                .thenReturn(Optional.of(Student.builder().id(1L).classroom(classroom).build()));
        when(scheduleRepository.findByClassroom_ClassIdAndSemester_Id(10L, 2L)).thenReturn(List.of());

        studentService.getSchedule(1L, 2L);

        verify(scheduleRepository).findByClassroom_ClassIdAndSemester_Id(10L, 2L);
    }
}
