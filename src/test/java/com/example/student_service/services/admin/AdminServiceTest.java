package com.example.student_service.services.admin;

import com.example.student_service.dtos.request.SemesterRequest;
import com.example.student_service.entities.AcademicYear;
import com.example.student_service.entities.Semester;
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
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock UserRepository userRepository;
    @Mock StudentRepository studentRepository;
    @Mock TeacherRepository teacherRepository;
    @Mock ClassroomRepository classroomRepository;
    @Mock SubjectRepository subjectRepository;
    @Mock ClassSubjectTeacherRepository classSubjectTeacherRepository;
    @Mock ScheduleRepository scheduleRepository;
    @Mock AcademicYearRepository academicYearRepository;
    @Mock SemesterRepository semesterRepository;
    @Mock org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    @Mock GradeRepository gradeRepository;

    @InjectMocks AdminService adminService;

    @Test
    void updateSemesterRejectsDuplicateNameInAcademicYear() {
        Semester current = Semester.builder().id(1L).build();
        Semester duplicate = Semester.builder().id(2L).build();
        when(semesterRepository.findById(1L)).thenReturn(Optional.of(current));
        when(academicYearRepository.findById(10L)).thenReturn(Optional.of(AcademicYear.builder().id(10L).build()));
        when(semesterRepository.findByNameAndAcademicYear_Id("Semester 1", 10L))
                .thenReturn(Optional.of(duplicate));
        SemesterRequest request = new SemesterRequest("Semester 1", 10L, null, null);

        ApiException exception = assertThrows(
                ApiException.class, () -> adminService.updateSemester(1L, request));

        assertEquals(ErrorCode.SEMESTER_EXISTS, exception.getErrorCode());
        verify(semesterRepository, never()).save(any());
    }

    @Test
    void updateSemesterAllowsKeepingItsOwnName() {
        Semester current = Semester.builder().id(1L).build();
        when(semesterRepository.findById(1L)).thenReturn(Optional.of(current));
        when(academicYearRepository.findById(10L)).thenReturn(Optional.of(AcademicYear.builder().id(10L).build()));
        when(semesterRepository.findByNameAndAcademicYear_Id("Semester 1", 10L))
                .thenReturn(Optional.of(current));
        when(semesterRepository.save(current)).thenReturn(current);
        SemesterRequest request = new SemesterRequest("Semester 1", 10L, null, null);

        Semester updated = adminService.updateSemester(1L, request);

        assertSame(current, updated);
        verify(semesterRepository).save(current);
    }
}
