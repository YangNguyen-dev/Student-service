package com.example.student_service.exception;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.experimental.FieldDefaults;

@Getter
@AllArgsConstructor
@FieldDefaults(level = lombok.AccessLevel.PRIVATE, makeFinal = true)
public enum ErrorCode {
    UNCATEGORIZED_EXIT(9999, "Uncategorized exit"),
    USER_EXISTS(1001, "User already exists"),
    USER_NOT_FOUND(1002, "User not found"),
    INVALID_PASSWORD(1003, "Mật khẩu hiện tại không đúng"),
    INVALID_ROLE(1004, "Chỉ được đăng ký với vai trò Học sinh hoặc Giáo viên"),
    STUDENT_NOT_FOUND(1005, "Student not found"),
    TEACHER_NOT_FOUND(1006, "Teacher not found"),
    CLASSROOM_NOT_FOUND(1007, "Classroom not found"),
    SUBJECT_NOT_FOUND(1008, "Subject not found"),
    NOT_TEACHING_CLASS(1009, "You are not teaching this class"),
    STUDENT_NO_CLASS(1010, "Student has no assigned class"),
    STUDENT_NOT_IN_CLASS(1011, "Student does not belong to this class"),
    CLASSROOM_EXISTS(1012, "Classroom name already exists"),
    SUBJECT_EXISTS(1013, "Subject name already exists"),
    SCHEDULE_NOT_FOUND(1014, "Schedule not found"),
    SCHEDULE_CLASS_CONFLICT(1015, "Lớp đã có tiết học vào thời điểm này"),
    SCHEDULE_TEACHER_CONFLICT(1016, "Giáo viên đã có lịch dạy vào thời điểm này"),
    ACADEMIC_YEAR_NOT_FOUND(1017, "Không tìm thấy năm học"),
    ACADEMIC_YEAR_EXISTS(1018, "Tên năm học đã tồn tại"),
    SEMESTER_NOT_FOUND(1019, "Không tìm thấy học kỳ"),
    SEMESTER_EXISTS(1020, "Học kỳ đã tồn tại trong năm học này"),
    NO_CURRENT_SEMESTER(1021, "Chưa có học kỳ nào được kích hoạt"),
    NOTIFICATION_NOT_FOUND(1022, "Không tìm thấy thông báo"),
    ACCOUNT_BANNED(1023, "Tài khoản của bạn đã bị khóa"),
    ACCOUNT_NOT_APPROVED(1024, "Tài khoản đang chờ duyệt hoặc đã bị từ chối"),
    REGISTRATION_ALREADY_PROCESSED(1025, "Đăng ký này đã được xử lý"),
    GRADE_BOOK_LOCKED(1026, "Sổ điểm của học kỳ này đã bị khóa"),
    CONDUCT_NOT_FOUND(1027, "Không tìm thấy hạnh kiểm"),
    EMAIL_EXISTS(1028, "Email đã được đăng ký"),
    INVALID_CONDUCT_RATING(1029, "Xếp loại hạnh kiểm không hợp lệ (TOT/KHA/TB/YEU)"),
    ACCOUNT_PENDING(1030, "Tài khoản đang chờ quản trị viên duyệt"),
    ACCOUNT_REJECTED(1031, "Đăng ký của bạn đã bị từ chối"),
    CANNOT_BAN_SELF(1032, "Không thể tự khóa tài khoản của chính mình"),
    CANNOT_BAN_ADMIN(1033, "Không thể khóa tài khoản quản trị viên"),
    ;
    int code;
    String message;
}
