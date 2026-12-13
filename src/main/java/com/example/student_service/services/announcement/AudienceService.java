package com.example.student_service.services.announcement;

import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.profile.StudentProfileService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Xác định người nhận của thông báo / nhắc việc và kiểm tra phạm vi gửi.
 * Admin: toàn trường, vai trò, khối, lớp, cá nhân. GV: chỉ lớp mình chủ nhiệm/được phân công và HS của các lớp đó.
 * HS không được tạo thông báo.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class AudienceService {

    UserRepository userRepository;
    ClassroomRepository classroomRepository;
    StudentRepository studentRepository;
    SemesterRepository semesterRepository;
    AccessService accessService;

    /** Kết quả xác định đối tượng nhận: chuẩn hóa giá trị + nhãn dễ đọc. */
    public record Audience(Announcement.Scope scope, String value, String label) {
    }

    public record ClassOption(Long classId, String className, Integer gradeLevel) {
    }

    public record UserOption(Long userId, String name, String role, String detail) {
    }

    /** Người tạo: Admin hoặc GV; HS → FORBIDDEN. Trả về true nếu là Admin. */
    public boolean requireSender(Long userId) {
        User u = accessService.requireUser(userId);
        if (AccessService.hasRole(u, Roles.ADMIN)) return true;
        if (AccessService.hasRole(u, Roles.TEACHER)) return false;
        throw new ApiException(ErrorCode.FORBIDDEN, "Học sinh không được tạo thông báo");
    }

    /** Kiểm tra quyền gửi tới phạm vi và chuẩn hóa giá trị. */
    public Audience validate(Long senderId, Announcement.Scope scope, List<String> rawValues) {
        boolean admin = requireSender(senderId);
        if (scope == null) throw new ApiException(ErrorCode.AUDIENCE_EMPTY);
        List<String> values = rawValues == null ? List.of() : rawValues.stream()
                .filter(Objects::nonNull).map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        if (scope != Announcement.Scope.ALL && values.isEmpty()) throw new ApiException(ErrorCode.AUDIENCE_EMPTY);
        if (!admin && scope != Announcement.Scope.CLASS && scope != Announcement.Scope.USER) {
            throw new ApiException(ErrorCode.AUDIENCE_NOT_ALLOWED);
        }
        Set<Long> allowedClasses = admin ? null : AccessService.classIdsOf(accessService.requireTeacher(senderId));

        return switch (scope) {
            case ALL -> new Audience(scope, null, "Toàn trường");
            case ROLE -> {
                List<String> roles = new ArrayList<>();
                for (String v : values) {
                    String r = v.toUpperCase(Locale.ROOT);
                    if (!Set.of("STUDENT", "TEACHER", "ADMIN").contains(r)) throw new ApiException(ErrorCode.INVALID_REQUEST, "Vai trò không hợp lệ: " + v);
                    roles.add(r);
                }
                yield new Audience(scope, String.join(",", roles),
                        roles.stream().map(AudienceService::roleLabel).collect(Collectors.joining(", ")));
            }
            case GRADE -> {
                List<String> grades = new ArrayList<>();
                for (String v : values) {
                    if (!Set.of("10", "11", "12").contains(v)) throw new ApiException(ErrorCode.INVALID_REQUEST, "Khối không hợp lệ: " + v);
                    grades.add(v);
                }
                yield new Audience(scope, String.join(",", grades), "Khối " + String.join(", ", grades));
            }
            case CLASS -> {
                List<Long> ids = parseIds(values);
                List<String> names = new ArrayList<>();
                for (Long id : ids) {
                    if (allowedClasses != null && !allowedClasses.contains(id)) throw new ApiException(ErrorCode.AUDIENCE_NOT_ALLOWED);
                    Classroom c = classroomRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.CLASSROOM_NOT_FOUND));
                    names.add(c.getClassroomName());
                }
                yield new Audience(scope, join(ids), "Lớp " + String.join(", ", names));
            }
            case USER -> {
                List<Long> ids = parseIds(values);
                List<String> names = new ArrayList<>();
                for (Long id : ids) {
                    User u = userRepository.findById(id).orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
                    if (allowedClasses != null) {
                        Student st = accessService.findStudent(id).orElseThrow(() -> new ApiException(ErrorCode.AUDIENCE_NOT_ALLOWED));
                        if (st.getClassroom() == null || !allowedClasses.contains(st.getClassroom().getClassId())) {
                            throw new ApiException(ErrorCode.AUDIENCE_NOT_ALLOWED);
                        }
                    }
                    names.add(AccessService.displayName(u));
                }
                String label = names.size() <= 5 ? String.join(", ", names)
                        : String.join(", ", names.subList(0, 5)) + " và " + (names.size() - 5) + " người khác";
                yield new Audience(scope, join(ids), label);
            }
        };
    }

    /** Danh sách người nhận (đang hoạt động) tại thời điểm gửi. */
    public List<User> resolve(Announcement.Scope scope, String value) {
        Map<Long, User> out = new LinkedHashMap<>();
        List<String> values = value == null || value.isBlank() ? List.of() : Arrays.asList(value.split(","));
        switch (scope) {
            case ALL -> {
                userRepository.findActiveByRole(Roles.STUDENT).forEach(u -> out.put(u.getUserId(), u));
                userRepository.findActiveByRole(Roles.TEACHER).forEach(u -> out.put(u.getUserId(), u));
            }
            case ROLE -> values.forEach(r -> userRepository.findActiveByRole(Roles.valueOf(r.trim()))
                    .forEach(u -> out.put(u.getUserId(), u)));
            case GRADE -> {
                Set<Integer> grades = values.stream().map(v -> Integer.valueOf(v.trim())).collect(Collectors.toSet());
                List<Long> classIds = currentClasses().stream()
                        .filter(c -> grades.contains(StudentProfileService.gradeLevel(c)))
                        .map(Classroom::getClassId).toList();
                addStudents(out, classIds);
            }
            case CLASS -> addStudents(out, parseIds(values));
            case USER -> parseIds(values).forEach(id -> userRepository.findById(id).ifPresent(u -> {
                if (isActive(u)) out.put(u.getUserId(), u);
            }));
        }
        return new ArrayList<>(out.values());
    }

    /** Lớp người gửi được chọn: Admin → mọi lớp năm học hiện tại; GV → lớp của mình. */
    public List<ClassOption> classOptions(Long senderId) {
        boolean admin = requireSender(senderId);
        List<Classroom> classes;
        if (admin) {
            classes = currentClasses();
        } else {
            Set<Long> ids = AccessService.classIdsOf(accessService.requireTeacher(senderId));
            classes = classroomRepository.findAllById(ids);
        }
        return classes.stream()
                .sorted(Comparator.comparing(Classroom::getClassroomName))
                .map(c -> new ClassOption(c.getClassId(), c.getClassroomName(), StudentProfileService.gradeLevel(c)))
                .toList();
    }

    /** Tìm người nhận cá nhân: Admin → mọi người dùng; GV → HS các lớp của mình. */
    public List<UserOption> userOptions(Long senderId, String q) {
        boolean admin = requireSender(senderId);
        String needle = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        List<UserOption> out = new ArrayList<>();
        if (admin) {
            for (Roles role : List.of(Roles.STUDENT, Roles.TEACHER, Roles.ADMIN)) {
                for (User u : userRepository.findActiveByRole(role)) {
                    out.add(new UserOption(u.getUserId(), AccessService.displayName(u), role.name(), u.getUsername()));
                }
            }
        } else {
            Set<Long> ids = AccessService.classIdsOf(accessService.requireTeacher(senderId));
            for (Student st : studentRepository.findByClassroom_ClassIdIn(ids)) {
                out.add(new UserOption(st.getId(), AccessService.displayName(st.getUser()), "STUDENT",
                        st.getStudentCode() + (st.getClassroom() != null ? " · " + st.getClassroom().getClassroomName() : "")));
            }
        }
        return out.stream()
                .filter(o -> needle.isEmpty() || (o.name() != null && o.name().toLowerCase(Locale.ROOT).contains(needle))
                        || (o.detail() != null && o.detail().toLowerCase(Locale.ROOT).contains(needle)))
                .limit(50).toList();
    }

    private List<Classroom> currentClasses() {
        return semesterRepository.findByIsCurrentTrue()
                .map(s -> classroomRepository.findByAcademicYear_Id(s.getAcademicYear().getId()))
                .orElseGet(classroomRepository::findAll);
    }

    private void addStudents(Map<Long, User> out, Collection<Long> classIds) {
        if (classIds.isEmpty()) return;
        for (Student st : studentRepository.findByClassroom_ClassIdIn(classIds)) {
            if (isActive(st.getUser())) out.put(st.getId(), st.getUser());
        }
    }

    static boolean isActive(User u) {
        return u != null && !Boolean.TRUE.equals(u.getIsBanned()) && u.isApproved();
    }

    static List<Long> parseIds(List<String> values) {
        try {
            return values.stream().map(String::trim).filter(s -> !s.isEmpty()).map(Long::valueOf).distinct().toList();
        } catch (NumberFormatException e) {
            throw new ApiException(ErrorCode.INVALID_REQUEST, "Mã đối tượng nhận không hợp lệ");
        }
    }

    static String join(List<Long> ids) {
        return ids.stream().map(String::valueOf).collect(Collectors.joining(","));
    }

    static String roleLabel(String role) {
        return switch (role) {
            case "STUDENT" -> "Toàn bộ học sinh";
            case "TEACHER" -> "Toàn bộ giáo viên";
            case "ADMIN" -> "Quản trị viên";
            default -> role;
        };
    }
}
