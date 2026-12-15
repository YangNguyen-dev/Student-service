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
<<<<<<< HEAD
    INVALID_ROLE(1004, "Public registration only supports the STUDENT role"),
=======
    INVALID_ROLE(1004, "Chỉ được đăng ký với vai trò Học sinh hoặc Giáo viên"),
>>>>>>> code/unittest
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
<<<<<<< HEAD
=======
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

    // ===== Dùng chung (v3) =====
    FORBIDDEN(1034, "Bạn không có quyền thực hiện thao tác này"),
    INVALID_REQUEST(1035, "Dữ liệu không hợp lệ"),
    REASON_REQUIRED(1036, "Vui lòng nhập lý do"),
    FILE_INVALID(1037, "Tệp không hợp lệ: chỉ nhận JPG, PNG hoặc PDF, tối đa 5MB"),
    FILE_NOT_FOUND(1038, "Không tìm thấy tệp đính kèm"),
    INVALID_DATE_RANGE(1039, "Ngày kết thúc không được trước ngày bắt đầu"),
    INVALID_STATUS(1040, "Trạng thái hiện tại không cho phép thao tác này"),

    // ===== Phòng học =====
    ROOM_NOT_FOUND(1041, "Không tìm thấy phòng học"),
    ROOM_EXISTS(1042, "Tên phòng đã tồn tại"),
    ROOM_INACTIVE(1043, "Phòng đang ngưng sử dụng"),
    ROOM_CONFLICT(1044, "Phòng đã có lịch vào thời điểm này"),
    ROOM_HAS_HISTORY(1045, "Phòng đã có lịch sử sử dụng, chỉ có thể ngưng sử dụng"),
    INVALID_PERIOD_RANGE(1046, "Khoảng tiết không hợp lệ (1-10, tiết bắt đầu không sau tiết kết thúc)"),
    BOOKING_NOT_FOUND(1047, "Không tìm thấy yêu cầu đăng ký phòng"),
    CHANGE_REQUEST_NOT_FOUND(1048, "Không tìm thấy đề xuất đổi phòng"),
    CHANGE_REQUEST_STALE(1049, "Đề xuất đã lỗi thời: phòng của tiết học đã thay đổi kể từ khi gửi đề xuất"),
    ROOM_NOT_REQUIRED(1050, "Tiết Chào cờ không xếp phòng"),

    // ===== Đơn nghỉ phép =====
    LEAVE_NOT_FOUND(1051, "Không tìm thấy đơn nghỉ phép"),
    LEAVE_OVERLAPPING_RANGES(1052, "Các khoảng thời gian nghỉ bị chồng lên nhau"),

    // ===== Hồ sơ học sinh =====
    GUARDIAN_NOT_FOUND(1061, "Không tìm thấy thông tin người thân"),
    REWARD_NOT_FOUND(1062, "Không tìm thấy khen thưởng"),
    DISCIPLINE_NOT_FOUND(1063, "Không tìm thấy kỷ luật"),
    DISCIPLINE_NOT_VERIFIED(1064, "Chỉ ghi nhận kỷ luật đã được xác minh"),

    // ===== Thông báo mở rộng =====
    ANNOUNCEMENT_NOT_FOUND(1071, "Không tìm thấy thông báo"),
    AUDIENCE_EMPTY(1072, "Không có người nhận nào phù hợp"),
    AUDIENCE_NOT_ALLOWED(1073, "Bạn chỉ được gửi cho lớp chủ nhiệm hoặc lớp được phân công"),
    SCHEDULE_TIME_INVALID(1074, "Thời điểm gửi phải ở tương lai"),
    REMINDER_NOT_FOUND(1075, "Không tìm thấy lịch nhắc"),
>>>>>>> code/unittest
    ;
    int code;
    String message;
}
