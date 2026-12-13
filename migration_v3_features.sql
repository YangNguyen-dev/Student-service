-- =====================================================
-- MIGRATION V3: Phòng học · Đơn nghỉ phép · Hồ sơ HS THPT · Thông báo mở rộng
-- MySQL 8.0+  •  Chạy MỘT LẦN trên CSDL sms đã có dữ liệu (tạo từ database.sql cũ).
-- CSDL mới: dùng database.sql (đã gồm toàn bộ phần dưới đây + dữ liệu mẫu).
-- Ghi chú: khi chạy ứng dụng với spring.jpa.hibernate.ddl-auto=update, Hibernate cũng tự tạo
-- các bảng/cột này; file này dùng khi muốn cập nhật CSDL thủ công, có kiểm soát.
-- =====================================================
USE sms;

-- =====================================================
-- 1. PHÒNG HỌC
-- =====================================================
CREATE TABLE IF NOT EXISTS rooms (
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
) ENGINE=InnoDB;

-- Khung giờ tiết học (tiết 1-10)
CREATE TABLE IF NOT EXISTS school_periods (
    period_number INT         NOT NULL,
    start_time    TIME        NOT NULL,
    end_time      TIME        NOT NULL,
    session       VARCHAR(20) DEFAULT NULL COMMENT 'MORNING / AFTERNOON',
    PRIMARY KEY (period_number)
) ENGINE=InnoDB;

-- Tiết TKB có thể có phòng hoặc chưa xếp phòng
ALTER TABLE schedules
    ADD COLUMN room_id BIGINT DEFAULT NULL,
    ADD CONSTRAINT fk_schedule_room FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE SET NULL;

-- Môn học có thể yêu cầu loại phòng (lệch loại chỉ cảnh báo)
ALTER TABLE subjects
    ADD COLUMN required_room_type VARCHAR(20) DEFAULT NULL COMMENT 'NULL = không yêu cầu';

-- Giáo viên mượn phòng
CREATE TABLE IF NOT EXISTS room_bookings (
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
    FOREIGN KEY (room_id)     REFERENCES rooms(room_id)     ON DELETE CASCADE,
    FOREIGN KEY (teacher_id)  REFERENCES teachers(user_id)  ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(user_id)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- Giáo viên đề xuất đổi phòng cho tiết TKB, Admin duyệt
CREATE TABLE IF NOT EXISTS room_change_requests (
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
    FOREIGN KEY (schedule_id)  REFERENCES schedules(schedules_id) ON DELETE CASCADE,
    FOREIGN KEY (from_room_id) REFERENCES rooms(room_id)          ON DELETE SET NULL,
    FOREIGN KEY (to_room_id)   REFERENCES rooms(room_id)          ON DELETE CASCADE,
    FOREIGN KEY (requested_by) REFERENCES teachers(user_id)       ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by)  REFERENCES users(user_id)          ON DELETE SET NULL
) ENGINE=InnoDB;

-- Lịch sử đổi phòng của tiết TKB (lưu tên tại thời điểm đổi, không phụ thuộc bản ghi gốc)
CREATE TABLE IF NOT EXISTS timetable_room_history (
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
) ENGINE=InnoDB;

-- =====================================================
-- 2. ĐƠN NGHỈ PHÉP
-- =====================================================
CREATE TABLE IF NOT EXISTS leave_requests (
    leave_id                 BIGINT        NOT NULL AUTO_INCREMENT,
    requester_id             BIGINT        NOT NULL,
    requester_role           VARCHAR(20)   NOT NULL COMMENT 'STUDENT / TEACHER',
    class_id                 BIGINT        DEFAULT NULL COMMENT 'Lớp của HS tại thời điểm gửi',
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
    FOREIGN KEY (requester_id) REFERENCES users(user_id)       ON DELETE CASCADE,
    FOREIGN KEY (class_id)     REFERENCES classrooms(class_id) ON DELETE SET NULL,
    FOREIGN KEY (reviewed_by)  REFERENCES users(user_id)       ON DELETE SET NULL
) ENGINE=InnoDB;

-- Một đơn có thể gồm nhiều khoảng nghỉ (cả ngày / buổi / theo tiết)
CREATE TABLE IF NOT EXISTS leave_request_ranges (
    range_id    BIGINT      NOT NULL AUTO_INCREMENT,
    leave_id    BIGINT      NOT NULL,
    from_date   DATE        NOT NULL,
    to_date     DATE        NOT NULL,
    session     VARCHAR(20) NOT NULL DEFAULT 'FULL_DAY' COMMENT 'FULL_DAY / MORNING / AFTERNOON / PERIODS',
    period_from INT         DEFAULT NULL,
    period_to   INT         DEFAULT NULL,
    PRIMARY KEY (range_id),
    FOREIGN KEY (leave_id) REFERENCES leave_requests(leave_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- 3. HỒ SƠ HỌC SINH THPT
-- =====================================================
CREATE TABLE IF NOT EXISTS student_profiles (
    student_id                  BIGINT        NOT NULL,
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
    FOREIGN KEY (student_id)  REFERENCES students(user_id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES users(user_id)    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_guardians (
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
    FOREIGN KEY (student_id) REFERENCES students(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_rewards (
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
    FOREIGN KEY (student_id)       REFERENCES students(user_id)  ON DELETE CASCADE,
    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Kỷ luật: chỉ GVCN/Admin xem; chỉ lưu vụ việc đã xác minh; mọi thay đổi ghi audit_logs
CREATE TABLE IF NOT EXISTS student_disciplines (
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
    FOREIGN KEY (student_id)       REFERENCES students(user_id)  ON DELETE CASCADE,
    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 4. THÔNG BÁO SOẠN THỦ CÔNG + NHẮC VIỆC
-- =====================================================
CREATE TABLE IF NOT EXISTS announcements (
    announcement_id          BIGINT       NOT NULL AUTO_INCREMENT,
    title                    VARCHAR(255) NOT NULL,
    content                  TEXT         NOT NULL,
    type                     VARCHAR(50)  NOT NULL,
    priority                 VARCHAR(20)  NOT NULL DEFAULT 'NORMAL' COMMENT 'NORMAL / IMPORTANT / URGENT',
    link                     VARCHAR(500) DEFAULT NULL,
    attachment_name          VARCHAR(100) DEFAULT NULL,
    attachment_original_name VARCHAR(255) DEFAULT NULL,
    audience_scope           VARCHAR(20)  NOT NULL COMMENT 'ALL / ROLE / GRADE / CLASS / USER',
    audience_value           TEXT         DEFAULT NULL,
    audience_label           VARCHAR(500) DEFAULT NULL,
    created_by               BIGINT       DEFAULT NULL,
    reminder_event_id        BIGINT       DEFAULT NULL,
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
    FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Trạng thái theo từng người nhận nằm ở notifications (độc lập với trạng thái bản gốc)
ALTER TABLE notifications
    ADD COLUMN read_at         DATETIME    DEFAULT NULL,
    ADD COLUMN is_archived     BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN priority        VARCHAR(20) DEFAULT NULL,
    ADD COLUMN announcement_id BIGINT      DEFAULT NULL,
    ADD CONSTRAINT fk_notification_announcement
        FOREIGN KEY (announcement_id) REFERENCES announcements(announcement_id) ON DELETE CASCADE;

UPDATE notifications SET priority = 'NORMAL' WHERE priority IS NULL;

CREATE TABLE IF NOT EXISTS reminder_events (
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
    FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Mỗi mốc nhắc của mỗi phiên bản sự kiện chỉ gửi một lần (khóa duy nhất chống gửi trùng)
CREATE TABLE IF NOT EXISTS reminder_deliveries (
    delivery_id     BIGINT   NOT NULL AUTO_INCREMENT,
    event_id        BIGINT   NOT NULL,
    version         INT      NOT NULL,
    offset_minutes  INT      NOT NULL,
    announcement_id BIGINT   DEFAULT NULL,
    recipient_count INT      DEFAULT NULL,
    sent_at         DATETIME NOT NULL,
    PRIMARY KEY (delivery_id),
    UNIQUE KEY uk_reminder_delivery (event_id, version, offset_minutes),
    FOREIGN KEY (event_id) REFERENCES reminder_events(event_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- 5. NHẬT KÝ THAO TÁC (đổi phòng, duyệt đơn, sửa hồ sơ/kỷ luật, gửi/thu hồi thông báo)
-- =====================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id    BIGINT       NOT NULL AUTO_INCREMENT,
    entity_type VARCHAR(50)  NOT NULL,
    entity_id   BIGINT       NOT NULL,
    action      VARCHAR(50)  NOT NULL,
    actor_id    BIGINT       DEFAULT NULL,
    actor_name  VARCHAR(255) DEFAULT NULL,
    detail      TEXT         DEFAULT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (audit_id),
    INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB;

-- =====================================================
-- 6. DỮ LIỆU KHỞI TẠO: khung giờ 10 tiết (ứng dụng cũng tự tạo nếu bảng trống)
-- =====================================================
INSERT IGNORE INTO school_periods (period_number, start_time, end_time, session) VALUES
(1,  '07:00', '07:45', 'MORNING'),
(2,  '07:50', '08:35', 'MORNING'),
(3,  '08:55', '09:40', 'MORNING'),
(4,  '09:45', '10:30', 'MORNING'),
(5,  '10:35', '11:20', 'MORNING'),
(6,  '13:00', '13:45', 'AFTERNOON'),
(7,  '13:50', '14:35', 'AFTERNOON'),
(8,  '14:55', '15:40', 'AFTERNOON'),
(9,  '15:45', '16:30', 'AFTERNOON'),
(10, '16:35', '17:20', 'AFTERNOON');
