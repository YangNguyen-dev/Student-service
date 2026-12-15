package com.example.student_service.bug;

import com.example.student_service.entities.Role;
import com.example.student_service.entities.Teacher;
import com.example.student_service.entities.User;
import com.example.student_service.entities.UserRole;
import com.example.student_service.enums.Roles;
import com.example.student_service.repositories.ClassroomRepository;
import com.example.student_service.repositories.SemesterRepository;
import com.example.student_service.repositories.StudentRepository;
import com.example.student_service.repositories.UserRepository;
import com.example.student_service.services.announcement.AudienceService;
import com.example.student_service.services.common.AccessService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("bug")
class LogicBugTest {

    @Mock
    UserRepository userRepository;
    @Mock
    ClassroomRepository classroomRepository;
    @Mock
    StudentRepository studentRepository;
    @Mock
    SemesterRepository semesterRepository;
    @Mock
    AccessService accessService;
    @InjectMocks
    AudienceService audienceService;

    @Test
    @DisplayName("BUG-09: giáo viên chưa có lớp nào thì không được query findByClassroom_ClassIdIn với tập rỗng")
    void userOptions_emptyClassIds_shouldNotQuery() {
        User teacherUser = User.builder()
                .userId(1L)
                .username("gv_empty")
                .build();
        teacherUser.setUserRoles(List.of(UserRole.builder()
                .user(teacherUser)
                .role(Role.builder().name(Roles.TEACHER).build())
                .build()));

        Teacher teacherWithoutClasses = Teacher.builder()
                .id(1L)
                .user(teacherUser)
                .classroom(null)
                .classSubjects(List.of())
                .schedules(List.of())
                .build();

        when(accessService.requireUser(1L)).thenReturn(teacherUser);
        when(accessService.requireTeacher(1L)).thenReturn(teacherWithoutClasses);

        audienceService.userOptions(1L, null);

        verify(studentRepository, never()).findByClassroom_ClassIdIn(any());
    }
}
