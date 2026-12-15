-- =====================================================================
-- HỆ THỐNG QUẢN LÝ HỌC TẬP (SMS) — FILE 1/2: TẠO CƠ SỞ DỮ LIỆU
-- MySQL 8.0+ · utf8mb4
--
-- Tạo mới toàn bộ CSDL `sms` (29 bảng) khớp với các entity của ứng dụng.
-- Chạy file này TRƯỚC, sau đó chạy 02_data.sql để nạp dữ liệu mẫu.
--
--   mysql -u root -p < 01_schema.sql
--   mysql -u root -p < 02_data.sql
--
-- CẢNH BÁO: dòng DROP DATABASE bên dưới XÓA toàn bộ CSDL sms hiện có.
--
-- Quy ước lưu trữ:
--   · students.gender / teachers.gender: 0 = Nam, 1 = Nữ, 2 = Khác (thứ tự enum Gender)
--   · schedules.day: 0 = Thứ 2 … 5 = Thứ 7 (thứ tự enum Day)
--   · Các trạng thái/loại khác lưu dạng chữ (VD: 'PENDING', 'APPROVED').
-- =====================================================================

DROP DATABASE IF EXISTS sms;
CREATE DATABASE sms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sms;

-- =====================================================================
-- A. TÀI KHOẢN & PHÂN QUYỀN
-- =====================================================================

CREATE TABLE roles (
    role_id     INT          NOT NULL AUTO_INCREMENT,
    name        VARCHAR(50)  NOT NULL UNIQUE COMMENT 'ADMIN / STUDENT / TEACHER',
    description VARCHAR(255) DEFAULT NULL,
    PRIMARY KEY (role_id)
) ENGINE=InnoDB COMMENT='Vai trò';

CREATE TABLE users (
    user_id          BIGINT       NOT NULL AUTO_INCREMENT,
    username         VARCHAR(150) NOT NULL UNIQUE,
    email            VARCHAR(150) NOT NULL UNIQUE,
    full_name        VARCHAR(255) DEFAULT NULL,
    avatar_url       VARCHAR(500) DEFAULT NULL,
    password_hash    VARCHAR(255) NOT NULL COMMENT 'BCrypt',
    is_banned        BOOLEAN      NOT NULL DEFAULT FALSE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'APPROVED' COMMENT 'PENDING / APPROVED / REJECTED (duyệt đăng ký)',
    requested_role   VARCHAR(20)  DEFAULT NULL COMMENT 'Vai trò xin khi đăng ký',
    rejection_reason VARCHAR(500) DEFAULT NULL COMMENT 'Lý do từ chối đăng ký',
    PRIMARY KEY (user_id)
) ENGINE=InnoDB COMMENT='Người dùng';

CREATE TABLE user_roles (
    user_id    BIGINT   NOT NULL,
    role_id    INT      NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Phân quyền (N-N)';

-- =====================================================================
-- B. NĂM HỌC, HỌC KỲ, PHÒNG HỌC, MÔN HỌC
-- =====================================================================

CREATE TABLE academic_years (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    name       VARCHAR(50) NOT NULL UNIQUE COMMENT 'VD: 2025-2026',
    start_date DATE        DEFAULT NULL,
    end_date   DATE        DEFAULT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB COMMENT='Năm học';

CREATE TABLE semesters (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    name             VARCHAR(50) NOT NULL COMMENT 'VD: Học kỳ 1',
    academic_year_id BIGINT      NOT NULL,
    start_date       DATE        DEFAULT NULL,
    end_date         DATE        DEFAULT NULL,
    is_current       BOOLEAN     DEFAULT FALSE COMMENT 'Học kỳ đang hoạt động',
    grade_lock_date  DATE        DEFAULT NULL COMMENT 'Từ ngày này không sửa điểm được',
    PRIMARY KEY (id),
    UNIQUE KEY uq_semester_year (name, academic_year_id),
    CONSTRAINT fk_semester_year FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Học kỳ';

CREATE TABLE rooms (
    room_id         BIGINT       NOT NULL AUTO_INCREMENT,
    name            VARCHAR(100) NOT NULL UNIQUE,
    room_type       VARCHAR(20)  NOT NULL DEFAULT 'NORMAL' COMMENT 'NORMAL / LABORATORY / COMPUTER',
    capacity        INT          DEFAULT NULL,
    building        VARCHAR(100) DEFAULT NULL,
    floor           INT          DEFAULT NULL,
    description     VARCHAR(500) DEFAULT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE / INACTIVE',
    inactive_reason VARCHAR(500) DEFAULT NULL,
    created_at      DATETIME     DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (room_id)
) ENGINE=InnoDB COMMENT='Phòng học';

CREATE TABLE school_periods (
    period_number INT         NOT NULL COMMENT 'Tiết 1-10',
    start_time    TIME        NOT NULL,
    end_time      TIME        NOT NULL,
    session       VARCHAR(20) DEFAULT NULL COMMENT 'MORNING / AFTERNOON',
    PRIMARY KEY (period_number)
) ENGINE=InnoDB COMMENT='Khung giờ tiết học';

CREATE TABLE subjects (
    subject_id         BIGINT       NOT NULL AUTO_INCREMENT,
    subject_name       VARCHAR(150) NOT NULL UNIQUE,
    description        VARCHAR(255) DEFAULT NULL,
    required_room_type VARCHAR(20)  DEFAULT NULL COMMENT 'Loại phòng yêu cầu (NULL = không yêu cầu; sai loại chỉ cảnh báo)',
    PRIMARY KEY (subject_id)
) ENGINE=InnoDB COMMENT='Môn học';

-- =====================================================================
-- C. GIÁO VIÊN, LỚP HỌC, HỌC SINH, PHÂN CÔNG
-- =====================================================================

CREATE TABLE teachers (
    user_id       BIGINT      NOT NULL COMMENT '1-1 với users',
    teacher_code  VARCHAR(50) NOT NULL UNIQUE,
    date_of_birth DATE        DEFAULT NULL,
    gender        TINYINT     DEFAULT NULL COMMENT '0=Nam 1=Nữ 2=Khác',
    subject_id    BIGINT      DEFAULT NULL COMMENT 'Môn phụ trách',
    PRIMARY KEY (user_id),
    CONSTRAINT fk_teacher_user    FOREIGN KEY (user_id)    REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_teacher_subject FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Giáo viên';

CREATE TABLE classrooms (
    class_id         BIGINT       NOT NULL AUTO_INCREMENT,
    classroom_name   VARCHAR(100) NOT NULL,
    max_students     INT          DEFAULT NULL,
    academic_year_id BIGINT       DEFAULT NULL,
    teacher_id       BIGINT       DEFAULT NULL UNIQUE COMMENT 'Giáo viên chủ nhiệm (mỗi GV chủ nhiệm tối đa 1 lớp)',
    PRIMARY KEY (class_id),
    UNIQUE KEY uq_classroom_year (classroom_name, academic_year_id),
    CONSTRAINT fk_classroom_year    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL,
    CONSTRAINT fk_classroom_teacher FOREIGN KEY (teacher_id)       REFERENCES teachers(user_id)  ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Lớp học';

CREATE TABLE students (
    user_id       BIGINT      NOT NULL COMMENT '1-1 với users',
    student_code  VARCHAR(50) NOT NULL UNIQUE,
    date_of_birth DATE        DEFAULT NULL,
    gender        TINYINT     DEFAULT NULL COMMENT '0=Nam 1=Nữ 2=Khác',
    class_id      BIGINT      DEFAULT NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_student_user  FOREIGN KEY (user_id)  REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_student_class FOREIGN KEY (class_id) REFERENCES classrooms(class_id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Học sinh';

CREATE TABLE class_subjects (
    id         BIGINT NOT NULL AUTO_INCREMENT,
    class_id   BIGINT NOT NULL,
    subject_id BIGINT NOT NULL,
    teacher_id BIGINT DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_class_subject (class_id, subject_id),
    CONSTRAINT fk_cs_class   FOREIGN KEY (class_id)   REFERENCES classrooms(class_id) ON DELETE CASCADE,
    CONSTRAINT fk_cs_subject FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE CASCADE,
    CONSTRAINT fk_cs_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(user_id)    ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Phân công giảng dạy (Lớp × Môn × GV)';

-- =====================================================================
-- D. THỜI KHÓA BIỂU & PHÒNG HỌC
-- =====================================================================

CREATE TABLE schedules (
    schedules_id  BIGINT      NOT NULL AUTO_INCREMENT,
    day           TINYINT     NOT NULL COMMENT '0=Thứ 2 … 5=Thứ 7',
    period_number INT         NOT NULL COMMENT 'Tiết 1-10',
    class_id      BIGINT      DEFAULT NULL,
    subject_id    BIGINT      DEFAULT NULL,
    teacher_id    BIGINT      DEFAULT NULL,
    schedule_type VARCHAR(50) DEFAULT NULL COMMENT 'NULL = tiết học, HOMEROOM = sinh hoạt lớp, CEREMONY = chào cờ',
    semester_id   BIGINT      DEFAULT NULL,
    room_id       BIGINT      DEFAULT NULL COMMENT 'NULL = chưa xếp phòng',
    PRIMARY KEY (schedules_id),
    INDEX idx_schedule_slot (semester_id, day, period_number),
    CONSTRAINT fk_schedule_class    FOREIGN KEY (class_id)    REFERENCES classrooms(class_id) ON DELETE CASCADE,
    CONSTRAINT fk_schedule_subject  FOREIGN KEY (subject_id)  REFERENCES subjects(subject_id) ON DELETE SET NULL,
    CONSTRAINT fk_schedule_teacher  FOREIGN KEY (teacher_id)  REFERENCES teachers(user_id)    ON DELETE SET NULL,
    CONSTRAINT fk_schedule_semester FOREIGN KEY (semester_id) REFERENCES semesters(id)        ON DELETE SET NULL,
    CONSTRAINT fk_schedule_room     FOREIGN KEY (room_id)     REFERENCES rooms(room_id)       ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Thời khóa biểu';

CREATE TABLE room_bookings (
    booking_id       BIGINT       NOT NULL AUTO_INCREMENT,
    room_id          BIGINT       NOT NULL,
    teacher_id       BIGINT       NOT NULL,
    booking_date     DATE         NOT NULL,
    period_from      INT          NOT NULL,
    period_to        INT          NOT NULL,
    attendees        INT          DEFAULT NULL,
    purpose          VARCHAR(500) NOT NULL,
    status           VARCHAR(20)  NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING / APPROVED / REJECTED / CANCELLED / COMPLETED',
    rejection_reason VARCHAR(500) DEFAULT NULL,
    reviewed_by      BIGINT       DEFAULT NULL,
    reviewed_at      DATETIME     DEFAULT NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (booking_id),
    INDEX idx_booking_room_date (room_id, booking_date),
    CONSTRAINT fk_booking_room     FOREIGN KEY (room_id)     REFERENCES rooms(room_id)    ON DELETE CASCADE,
    CONSTRAINT fk_booking_teacher  FOREIGN KEY (teacher_id)  REFERENCES teachers(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_booking_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id)    ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Giáo viên mượn phòng';

CREATE TABLE room_change_requests (
    request_id       BIGINT       NOT NULL AUTO_INCREMENT,
    schedule_id      BIGINT       NOT NULL,
    from_room_id     BIGINT       DEFAULT NULL,
    to_room_id       BIGINT       NOT NULL,
    requested_by     BIGINT       NOT NULL,
    reason           VARCHAR(500) NOT NULL,
    status           VARCHAR(20)  NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING / APPROVED / REJECTED / CANCELLED',
    rejection_reason VARCHAR(500) DEFAULT NULL,
    reviewed_by      BIGINT       DEFAULT NULL,
    reviewed_at      DATETIME     DEFAULT NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (request_id),
    CONSTRAINT fk_rcr_schedule  FOREIGN KEY (schedule_id)  REFERENCES schedules(schedules_id) ON DELETE CASCADE,
    CONSTRAINT fk_rcr_from_room FOREIGN KEY (from_room_id) REFERENCES rooms(room_id)          ON DELETE SET NULL,
    CONSTRAINT fk_rcr_to_room   FOREIGN KEY (to_room_id)   REFERENCES rooms(room_id)          ON DELETE CASCADE,
    CONSTRAINT fk_rcr_teacher   FOREIGN KEY (requested_by) REFERENCES teachers(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_rcr_reviewer  FOREIGN KEY (reviewed_by)  REFERENCES users(user_id)          ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Giáo viên đề xuất đổi phòng cho tiết TKB';

CREATE TABLE timetable_room_history (
    history_id      BIGINT       NOT NULL AUTO_INCREMENT,
    schedule_id     BIGINT       NOT NULL,
    schedule_label  VARCHAR(255) DEFAULT NULL,
    old_room_id     BIGINT       DEFAULT NULL,
    old_room_name   VARCHAR(100) DEFAULT NULL,
    new_room_id     BIGINT       DEFAULT NULL,
    new_room_name   VARCHAR(100) DEFAULT NULL,
    source          VARCHAR(20)  NOT NULL COMMENT 'ASSIGN / DIRECT_CHANGE / REQUEST',
    reason          VARCHAR(500) DEFAULT NULL,
    changed_by      BIGINT       DEFAULT NULL,
    changed_by_name VARCHAR(255) DEFAULT NULL,
    changed_at      DATETIME     NOT NULL,
    PRIMARY KEY (history_id),
    INDEX idx_room_history_schedule (schedule_id)
) ENGINE=InnoDB COMMENT='Lịch sử đổi phòng của tiết TKB (lưu tên tại thời điểm đổi)';

-- =====================================================================
-- E. ĐIỂM SỐ & HẠNH KIỂM
-- =====================================================================

CREATE TABLE grades (
    ma_diem      BIGINT NOT NULL AUTO_INCREMENT,
    diem_mieng   DOUBLE DEFAULT NULL COMMENT 'Thường xuyên 1',
    diem_15_phut DOUBLE DEFAULT NULL COMMENT 'Thường xuyên 2',
    diem_giua_ky DOUBLE DEFAULT NULL,
    diem_cuoi_ky DOUBLE DEFAULT NULL,
    student_id   BIGINT NOT NULL,
    subject_id   BIGINT DEFAULT NULL,
    teacher_id   BIGINT DEFAULT NULL,
    semester_id  BIGINT DEFAULT NULL,
    PRIMARY KEY (ma_diem),
    UNIQUE KEY uq_student_subject_semester (student_id, subject_id, semester_id),
    CONSTRAINT fk_grade_student  FOREIGN KEY (student_id)  REFERENCES students(user_id)    ON DELETE CASCADE,
    CONSTRAINT fk_grade_subject  FOREIGN KEY (subject_id)  REFERENCES subjects(subject_id) ON DELETE SET NULL,
    CONSTRAINT fk_grade_teacher  FOREIGN KEY (teacher_id)  REFERENCES teachers(user_id)    ON DELETE SET NULL,
    CONSTRAINT fk_grade_semester FOREIGN KEY (semester_id) REFERENCES semesters(id)        ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Điểm số';

CREATE TABLE conducts (
    conduct_id  BIGINT       NOT NULL AUTO_INCREMENT,
    student_id  BIGINT       NOT NULL,
    semester_id BIGINT       NOT NULL,
    rating      VARCHAR(10)  NOT NULL COMMENT 'TOT / KHA / TB / YEU',
    note        VARCHAR(500) DEFAULT NULL,
    PRIMARY KEY (conduct_id),
    UNIQUE KEY uq_conduct_student_semester (student_id, semester_id),
    CONSTRAINT fk_conduct_student  FOREIGN KEY (student_id)  REFERENCES students(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_conduct_semester FOREIGN KEY (semester_id) REFERENCES semesters(id)     ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Hạnh kiểm';

-- =====================================================================
-- F. THÔNG BÁO & NHẮC VIỆC
-- =====================================================================

CREATE TABLE announcements (
    announcement_id          BIGINT       NOT NULL AUTO_INCREMENT,
    title                    VARCHAR(255) NOT NULL,
    content                  TEXT         NOT NULL,
    type                     VARCHAR(50)  NOT NULL COMMENT 'GENERAL / ACADEMIC / EXAM / EVENT / PARENT_MEETING / DEADLINE / REMINDER / OTHER',
    priority                 VARCHAR(20)  NOT NULL DEFAULT 'NORMAL' COMMENT 'NORMAL / IMPORTANT / URGENT',
    link                     VARCHAR(500) DEFAULT NULL,
    attachment_name          VARCHAR(100) DEFAULT NULL,
    attachment_original_name VARCHAR(255) DEFAULT NULL,
    audience_scope           VARCHAR(20)  NOT NULL COMMENT 'ALL / ROLE / GRADE / CLASS / USER',
    audience_value           TEXT         DEFAULT NULL COMMENT 'Danh sách giá trị, cách nhau dấu phẩy',
    audience_label           VARCHAR(500) DEFAULT NULL,
    created_by               BIGINT       DEFAULT NULL,
    reminder_event_id        BIGINT       DEFAULT NULL COMMENT 'Thông báo sinh ra từ nhắc việc',
    status                   VARCHAR(20)  NOT NULL DEFAULT 'DRAFT' COMMENT 'DRAFT / SCHEDULED / SENT / RECALLED / EXPIRED',
    scheduled_at             DATETIME     DEFAULT NULL,
    sent_at                  DATETIME     DEFAULT NULL,
    expires_at               DATETIME     DEFAULT NULL,
    recalled_at              DATETIME     DEFAULT NULL,
    recall_reason            VARCHAR(500) DEFAULT NULL,
    recipient_count          INT          DEFAULT NULL,
    created_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               DATETIME     DEFAULT NULL,
    PRIMARY KEY (announcement_id),
    INDEX idx_announcement_status (status),
    CONSTRAINT fk_announcement_creator FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Thông báo soạn thủ công (bản gốc)';

CREATE TABLE notifications (
    notification_id BIGINT        NOT NULL AUTO_INCREMENT,
    user_id         BIGINT        NOT NULL COMMENT 'Người nhận',
    title           VARCHAR(255)  NOT NULL,
    message         VARCHAR(1000) DEFAULT NULL,
    type            VARCHAR(50)   DEFAULT NULL,
    link            VARCHAR(500)  DEFAULT NULL COMMENT 'Màn hình liên quan trong hệ thống',
    is_read         BOOLEAN       NOT NULL DEFAULT FALSE,
    read_at         DATETIME      DEFAULT NULL,
    is_archived     BOOLEAN       NOT NULL DEFAULT FALSE,
    priority        VARCHAR(20)   DEFAULT NULL COMMENT 'NORMAL / IMPORTANT / URGENT',
    announcement_id BIGINT        DEFAULT NULL COMMENT 'NULL = thông báo sự kiện hệ thống',
    created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notification_id),
    INDEX idx_notification_user (user_id, is_read, created_at),
    CONSTRAINT fk_notification_user         FOREIGN KEY (user_id)         REFERENCES users(user_id)                 ON DELETE CASCADE,
    CONSTRAINT fk_notification_announcement FOREIGN KEY (announcement_id) REFERENCES announcements(announcement_id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Thông báo theo từng người nhận (trạng thái đọc/lưu trữ riêng)';

CREATE TABLE reminder_events (
    event_id         BIGINT        NOT NULL AUTO_INCREMENT,
    title            VARCHAR(255)  NOT NULL,
    description      VARCHAR(1000) DEFAULT NULL,
    category         VARCHAR(30)   NOT NULL COMMENT 'EXAM / PARENT_MEETING / DEADLINE / ACTIVITY / GRADE_ENTRY / PROFILE_UPDATE',
    event_time       DATETIME      NOT NULL,
    offsets          VARCHAR(200)  NOT NULL COMMENT 'Số phút nhắc trước sự kiện, cách nhau dấu phẩy',
    audience_scope   VARCHAR(20)   NOT NULL,
    audience_value   TEXT          DEFAULT NULL,
    audience_label   VARCHAR(500)  DEFAULT NULL,
    link             VARCHAR(500)  DEFAULT NULL,
    status           VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE / CANCELLED',
    version          INT           NOT NULL DEFAULT 1 COMMENT 'Tăng khi sửa sự kiện → tính lại lịch nhắc',
    version_saved_at DATETIME      NOT NULL,
    created_by       BIGINT        DEFAULT NULL,
    created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME      DEFAULT NULL,
    PRIMARY KEY (event_id),
    CONSTRAINT fk_reminder_creator FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Sự kiện nhắc việc';

CREATE TABLE reminder_deliveries (
    delivery_id     BIGINT   NOT NULL AUTO_INCREMENT,
    event_id        BIGINT   NOT NULL,
    version         INT      NOT NULL,
    offset_minutes  INT      NOT NULL,
    announcement_id BIGINT   DEFAULT NULL,
    recipient_count INT      DEFAULT NULL,
    sent_at         DATETIME NOT NULL,
    PRIMARY KEY (delivery_id),
    UNIQUE KEY uk_reminder_delivery (event_id, version, offset_minutes),
    CONSTRAINT fk_delivery_event FOREIGN KEY (event_id) REFERENCES reminder_events(event_id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Mốc nhắc đã gửi (khóa duy nhất chống gửi trùng)';

-- =====================================================================
-- G. ĐƠN NGHỈ PHÉP
-- =====================================================================

CREATE TABLE leave_requests (
    leave_id                 BIGINT        NOT NULL AUTO_INCREMENT,
    requester_id             BIGINT        NOT NULL,
    requester_role           VARCHAR(20)   NOT NULL COMMENT 'STUDENT / TEACHER',
    class_id                 BIGINT        DEFAULT NULL COMMENT 'Lớp của HS lúc gửi',
    leave_type               VARCHAR(20)   NOT NULL COMMENT 'SICK / FAMILY / PERSONAL / OTHER',
    reason                   VARCHAR(1000) NOT NULL,
    contact_phone            VARCHAR(20)   DEFAULT NULL,
    attachment_name          VARCHAR(100)  DEFAULT NULL,
    attachment_original_name VARCHAR(255)  DEFAULT NULL,
    status                   VARCHAR(30)   NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING / APPROVED / REJECTED / NEED_ADDITIONAL_INFO / CANCELLED / COMPLETED',
    reviewer_note            VARCHAR(1000) DEFAULT NULL,
    reviewed_by              BIGINT        DEFAULT NULL,
    reviewed_at              DATETIME      DEFAULT NULL,
    retroactive              BOOLEAN       NOT NULL DEFAULT FALSE COMMENT 'Đơn gửi bổ sung sau ngày nghỉ',
    start_date               DATE          NOT NULL,
    end_date                 DATE          NOT NULL,
    total_days               DOUBLE        DEFAULT NULL,
    created_at               DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at               DATETIME      DEFAULT NULL,
    PRIMARY KEY (leave_id),
    INDEX idx_leave_requester (requester_id),
    INDEX idx_leave_class (class_id),
    CONSTRAINT fk_leave_requester FOREIGN KEY (requester_id) REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_leave_class     FOREIGN KEY (class_id)     REFERENCES classrooms(class_id) ON DELETE SET NULL,
    CONSTRAINT fk_leave_reviewer  FOREIGN KEY (reviewed_by)  REFERENCES users(user_id)       ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Đơn nghỉ phép';

CREATE TABLE leave_request_ranges (
    range_id    BIGINT      NOT NULL AUTO_INCREMENT,
    leave_id    BIGINT      NOT NULL,
    from_date   DATE        NOT NULL,
    to_date     DATE        NOT NULL,
    session     VARCHAR(20) NOT NULL DEFAULT 'FULL_DAY' COMMENT 'FULL_DAY / MORNING / AFTERNOON / PERIODS',
    period_from INT         DEFAULT NULL,
    period_to   INT         DEFAULT NULL,
    PRIMARY KEY (range_id),
    CONSTRAINT fk_range_leave FOREIGN KEY (leave_id) REFERENCES leave_requests(leave_id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Khoảng nghỉ của đơn (một đơn nhiều khoảng)';

-- =====================================================================
-- H. HỒ SƠ HỌC SINH THPT
-- =====================================================================

CREATE TABLE student_profiles (
    student_id                  BIGINT        NOT NULL COMMENT '1-1 với students',
    -- Lý lịch
    ethnicity                   VARCHAR(50)   DEFAULT NULL,
    nationality                 VARCHAR(50)   DEFAULT NULL,
    religion                    VARCHAR(50)   DEFAULT NULL,
    place_of_birth              VARCHAR(255)  DEFAULT NULL,
    hometown                    VARCHAR(255)  DEFAULT NULL,
    citizen_id                  VARCHAR(20)   DEFAULT NULL,
    citizen_id_issued_date      DATE          DEFAULT NULL,
    citizen_id_issued_place     VARCHAR(255)  DEFAULT NULL,
    permanent_address           VARCHAR(500)  DEFAULT NULL,
    current_address             VARCHAR(500)  DEFAULT NULL,
    union_join_date             DATE          DEFAULT NULL,
    class_position              VARCHAR(100)  DEFAULT NULL,
    -- Tuyển sinh
    admission_year              INT           DEFAULT NULL,
    admission_grade             INT           DEFAULT NULL,
    admission_method            VARCHAR(100)  DEFAULT NULL,
    admission_preference        VARCHAR(50)   DEFAULT NULL,
    admission_score             DOUBLE        DEFAULT NULL,
    admission_score_detail      VARCHAR(500)  DEFAULT NULL,
    priority_score              DOUBLE        DEFAULT NULL,
    junior_high_school          VARCHAR(255)  DEFAULT NULL,
    junior_high_graduation_year INT           DEFAULT NULL,
    enrollment_date             DATE          DEFAULT NULL,
    enrollment_status           VARCHAR(50)   DEFAULT NULL,
    -- Liên lạc
    phone                       VARCHAR(20)   DEFAULT NULL,
    school_email                VARCHAR(150)  DEFAULT NULL,
    personal_email              VARCHAR(150)  DEFAULT NULL,
    emergency_contact_name      VARCHAR(255)  DEFAULT NULL,
    emergency_contact_relation  VARCHAR(50)   DEFAULT NULL,
    emergency_contact_phone     VARCHAR(20)   DEFAULT NULL,
    -- Hoàn cảnh gia đình (hạn chế: chỉ HS, GVCN, Admin)
    household_size              INT           DEFAULT NULL,
    siblings_count              INT           DEFAULT NULL,
    circumstance_level          VARCHAR(50)   DEFAULT NULL,
    policy_category             VARCHAR(255)  DEFAULT NULL,
    circumstance_note           VARCHAR(1000) DEFAULT NULL,
    -- Xác minh
    verification_status         VARCHAR(20)   NOT NULL DEFAULT 'DRAFT' COMMENT 'DRAFT / NEED_UPDATE / VERIFIED',
    verification_note           VARCHAR(1000) DEFAULT NULL,
    verified_by                 BIGINT        DEFAULT NULL,
    verified_at                 DATETIME      DEFAULT NULL,
    updated_at                  DATETIME      DEFAULT NULL,
    PRIMARY KEY (student_id),
    CONSTRAINT fk_profile_student  FOREIGN KEY (student_id)  REFERENCES students(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_profile_verifier FOREIGN KEY (verified_by) REFERENCES users(user_id)    ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Hồ sơ học sinh';

CREATE TABLE student_guardians (
    guardian_id        BIGINT       NOT NULL AUTO_INCREMENT,
    student_id         BIGINT       NOT NULL,
    relationship       VARCHAR(20)  NOT NULL COMMENT 'FATHER / MOTHER / GUARDIAN / OTHER',
    full_name          VARCHAR(255) NOT NULL,
    birth_year         INT          DEFAULT NULL,
    occupation         VARCHAR(255) DEFAULT NULL,
    workplace          VARCHAR(255) DEFAULT NULL,
    phone              VARCHAR(20)  DEFAULT NULL,
    email              VARCHAR(150) DEFAULT NULL,
    address            VARCHAR(500) DEFAULT NULL,
    is_primary_contact BOOLEAN      NOT NULL DEFAULT FALSE,
    PRIMARY KEY (guardian_id),
    INDEX idx_guardian_student (student_id),
    CONSTRAINT fk_guardian_student FOREIGN KEY (student_id) REFERENCES students(user_id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='Cha mẹ / người giám hộ';

CREATE TABLE student_rewards (
    reward_id              BIGINT        NOT NULL AUTO_INCREMENT,
    student_id             BIGINT        NOT NULL,
    title                  VARCHAR(255)  NOT NULL,
    reward_form            VARCHAR(100)  DEFAULT NULL,
    field                  VARCHAR(100)  DEFAULT NULL,
    reward_level           VARCHAR(50)   DEFAULT NULL,
    academic_year_id       BIGINT        DEFAULT NULL,
    award_date             DATE          DEFAULT NULL,
    issued_by              VARCHAR(255)  DEFAULT NULL,
    evidence_name          VARCHAR(100)  DEFAULT NULL,
    evidence_original_name VARCHAR(255)  DEFAULT NULL,
    note                   VARCHAR(1000) DEFAULT NULL,
    created_by             BIGINT        DEFAULT NULL,
    created_at             DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (reward_id),
    INDEX idx_reward_student (student_id),
    CONSTRAINT fk_reward_student FOREIGN KEY (student_id)       REFERENCES students(user_id)  ON DELETE CASCADE,
    CONSTRAINT fk_reward_year    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Khen thưởng';

CREATE TABLE student_disciplines (
    discipline_id          BIGINT        NOT NULL AUTO_INCREMENT,
    student_id             BIGINT        NOT NULL,
    content                VARCHAR(1000) NOT NULL,
    violation_date         DATE          NOT NULL,
    field                  VARCHAR(100)  DEFAULT NULL,
    action_taken           VARCHAR(255)  NOT NULL,
    decision_level         VARCHAR(50)   DEFAULT NULL,
    recorded_by            VARCHAR(255)  DEFAULT NULL,
    decided_by             VARCHAR(255)  DEFAULT NULL,
    decision_date          DATE          DEFAULT NULL,
    academic_year_id       BIGINT        DEFAULT NULL,
    evidence_name          VARCHAR(100)  DEFAULT NULL,
    evidence_original_name VARCHAR(255)  DEFAULT NULL,
    note                   VARCHAR(1000) DEFAULT NULL,
    created_by             BIGINT        DEFAULT NULL,
    created_at             DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at             DATETIME      DEFAULT NULL,
    PRIMARY KEY (discipline_id),
    INDEX idx_discipline_student (student_id),
    CONSTRAINT fk_discipline_student FOREIGN KEY (student_id)       REFERENCES students(user_id)  ON DELETE CASCADE,
    CONSTRAINT fk_discipline_year    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL
) ENGINE=InnoDB COMMENT='Kỷ luật (chỉ GVCN/Admin xem, chỉ lưu vụ việc đã xác minh)';

-- =====================================================================
-- I. NHẬT KÝ THAO TÁC
-- =====================================================================

CREATE TABLE audit_logs (
    audit_id    BIGINT       NOT NULL AUTO_INCREMENT,
    entity_type VARCHAR(50)  NOT NULL COMMENT 'ROOM / LEAVE_REQUEST / STUDENT_PROFILE / ANNOUNCEMENT / ...',
    entity_id   BIGINT       NOT NULL,
    action      VARCHAR(50)  NOT NULL,
    actor_id    BIGINT       DEFAULT NULL,
    actor_name  VARCHAR(255) DEFAULT NULL,
    detail      TEXT         DEFAULT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (audit_id),
    INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB COMMENT='Nhật ký thao tác (đổi phòng, duyệt đơn, sửa hồ sơ, gửi/thu hồi thông báo...)';

-- Hoàn tất: 29 bảng. Tiếp theo chạy 02_data.sql.
