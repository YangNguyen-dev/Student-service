-- =====================================================
-- Migration v2 — Thông báo, Khóa tài khoản, Duyệt đăng ký,
--                Hạnh kiểm, Khóa sổ điểm
-- Chạy trên database `sms` hiện có (không drop dữ liệu).
-- =====================================================
USE sms;

-- 1) Users: isBanned + status + requestedRole
ALTER TABLE users
    ADD COLUMN is_banned      BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN status         VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    ADD COLUMN requested_role VARCHAR(20) DEFAULT NULL;

-- Các user đang có đều coi như đã APPROVED, không bị banned (default đã lo).

-- 1b) Lý do từ chối đăng ký (hiển thị khi người dùng đăng nhập).
--     Nếu đã chạy migration trước bản này, chỉ cần chạy riêng lệnh dưới
--     (hoặc để Hibernate ddl-auto=update tự thêm).
ALTER TABLE users
    ADD COLUMN rejection_reason VARCHAR(500) DEFAULT NULL;

-- 2) Semesters: ngày khóa sổ điểm
ALTER TABLE semesters
    ADD COLUMN grade_lock_date DATE DEFAULT NULL;

-- 3) Notifications
CREATE TABLE IF NOT EXISTS notifications (
    notification_id BIGINT       NOT NULL AUTO_INCREMENT,
    user_id         BIGINT       NOT NULL,
    title           VARCHAR(255) NOT NULL,
    message         VARCHAR(1000) DEFAULT NULL,
    type            VARCHAR(50)  DEFAULT NULL,
    link            VARCHAR(500) DEFAULT NULL,
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notification_id),
    INDEX idx_notification_user (user_id, is_read, created_at),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4) Conducts (hạnh kiểm)
CREATE TABLE IF NOT EXISTS conducts (
    conduct_id  BIGINT      NOT NULL AUTO_INCREMENT,
    student_id  BIGINT      NOT NULL,
    semester_id BIGINT      NOT NULL,
    rating      VARCHAR(10) NOT NULL COMMENT 'TOT/KHA/TB/YEU',
    note        VARCHAR(500) DEFAULT NULL,
    PRIMARY KEY (conduct_id),
    UNIQUE KEY uq_conduct_student_semester (student_id, semester_id),
    FOREIGN KEY (student_id)  REFERENCES students(user_id) ON DELETE CASCADE,
    FOREIGN KEY (semester_id) REFERENCES semesters(id)     ON DELETE CASCADE
) ENGINE=InnoDB;
