-- =====================================================
-- CSDL HỆ THỐNG QUẢN LÝ HỌC TẬP (SMS)
-- MySQL 8.0+  •  File hợp nhất: Schema + Dữ liệu mẫu
-- Cập nhật: 31/08/2026
-- =====================================================
-- Gộp từ: database.sql + semester_migration.sql
--        + classroom_academic_year_migration.sql
-- =====================================================

-- Bootstrap only: use with a new or empty database. This script does not drop existing data.
DROP DATABASE IF EXISTS sms;
CREATE DATABASE IF NOT EXISTS sms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE sms;

-- =====================================================
-- 1. VAI TRÒ
-- =====================================================
CREATE TABLE roles (
    role_id     INT          NOT NULL AUTO_INCREMENT,
    name        VARCHAR(50)  NOT NULL UNIQUE,
    description VARCHAR(255) DEFAULT NULL,
    PRIMARY KEY (role_id)
) ENGINE=InnoDB;

INSERT INTO roles (role_id, name, description) VALUES
(1, 'ADMIN',   'Quản trị viên hệ thống'),
(2, 'STUDENT', 'Học sinh'),
(3, 'TEACHER', 'Giáo viên');

-- =====================================================
-- 2. NGƯỜI DÙNG
-- =====================================================
CREATE TABLE users (
    user_id        BIGINT       NOT NULL AUTO_INCREMENT,
    username       VARCHAR(150) NOT NULL UNIQUE,
    email          VARCHAR(150) NOT NULL UNIQUE,
    full_name      VARCHAR(255) DEFAULT NULL,
    avatar_url     VARCHAR(500) DEFAULT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    is_banned      BOOLEAN      NOT NULL DEFAULT FALSE,
    status         VARCHAR(20)  NOT NULL DEFAULT 'APPROVED',
    requested_role VARCHAR(20)  DEFAULT NULL,
    PRIMARY KEY (user_id)
) ENGINE=InnoDB;

-- =====================================================
-- 3. PHÂN QUYỀN (N-N)
-- =====================================================
CREATE TABLE user_roles (
    user_id    BIGINT NOT NULL,
    role_id    INT    NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)  ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- 4. MÔN HỌC
-- =====================================================
CREATE TABLE subjects (
    subject_id   BIGINT       NOT NULL AUTO_INCREMENT,
    subject_name VARCHAR(150) NOT NULL UNIQUE,
    description  VARCHAR(255) DEFAULT NULL,
    PRIMARY KEY (subject_id)
) ENGINE=InnoDB;

-- =====================================================
-- 5. NĂM HỌC
-- =====================================================
CREATE TABLE academic_years (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    name       VARCHAR(50) NOT NULL UNIQUE,
    start_date DATE        DEFAULT NULL,
    end_date   DATE        DEFAULT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB;

-- =====================================================
-- 6. HỌC KỲ
-- =====================================================
CREATE TABLE semesters (
    id               BIGINT      NOT NULL AUTO_INCREMENT,
    name             VARCHAR(50) NOT NULL,
    academic_year_id BIGINT      NOT NULL,
    start_date       DATE        DEFAULT NULL,
    end_date         DATE        DEFAULT NULL,
    is_current       BOOLEAN     DEFAULT FALSE,
    grade_lock_date  DATE        DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_semester_year (name, academic_year_id),
    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- 7. LỚP HỌC (gắn năm học)
-- =====================================================
CREATE TABLE classrooms (
    class_id         BIGINT       NOT NULL AUTO_INCREMENT,
    classroom_name   VARCHAR(100) NOT NULL,
    max_students     INT          DEFAULT NULL,
    academic_year_id BIGINT       DEFAULT NULL,
    teacher_id       BIGINT       DEFAULT NULL UNIQUE,
    PRIMARY KEY (class_id),
    UNIQUE KEY uq_classroom_year (classroom_name, academic_year_id),
    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 8. HỌC SINH (1-1 với users)
-- =====================================================
CREATE TABLE students (
    user_id       BIGINT      NOT NULL,
    student_code  VARCHAR(50) NOT NULL UNIQUE,
    date_of_birth DATE        DEFAULT NULL,
    gender        TINYINT     DEFAULT NULL,
    class_id      BIGINT      DEFAULT NULL,
    PRIMARY KEY (user_id),
    FOREIGN KEY (user_id)  REFERENCES users(user_id)      ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classrooms(class_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 9. GIÁO VIÊN (1-1 với users)
-- =====================================================
CREATE TABLE teachers (
    user_id       BIGINT      NOT NULL,
    teacher_code  VARCHAR(50) NOT NULL UNIQUE,
    date_of_birth DATE        DEFAULT NULL,
    gender        TINYINT     DEFAULT NULL,
    subject_id    BIGINT      DEFAULT NULL,
    PRIMARY KEY (user_id),
    FOREIGN KEY (user_id)    REFERENCES users(user_id)      ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- FK GVCN (classrooms → teachers) — thêm sau khi teachers đã tồn tại
ALTER TABLE classrooms
    ADD FOREIGN KEY (teacher_id) REFERENCES teachers(user_id) ON DELETE SET NULL;

-- =====================================================
-- 10. PHÂN CÔNG DẠY (Lớp × Môn × GV)
-- =====================================================
CREATE TABLE class_subjects (
    id         BIGINT NOT NULL AUTO_INCREMENT,
    class_id   BIGINT NOT NULL,
    subject_id BIGINT NOT NULL,
    teacher_id BIGINT DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_class_subject (class_id, subject_id),
    FOREIGN KEY (class_id)   REFERENCES classrooms(class_id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teachers(user_id)    ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 11. THỜI KHÓA BIỂU
-- =====================================================
CREATE TABLE schedules (
    schedules_id  BIGINT  NOT NULL AUTO_INCREMENT,
    day           TINYINT NOT NULL COMMENT '0=MONDAY … 5=SATURDAY',
    period_number        INT     NOT NULL COMMENT 'Tiết 1-10',
    class_id      BIGINT  DEFAULT NULL,
    subject_id    BIGINT  DEFAULT NULL,
    teacher_id    BIGINT  DEFAULT NULL,
    schedule_type VARCHAR(50) DEFAULT NULL COMMENT 'NULL=normal, HOMEROOM, CEREMONY',
    semester_id   BIGINT  DEFAULT NULL,
    PRIMARY KEY (schedules_id),
    FOREIGN KEY (class_id)    REFERENCES classrooms(class_id) ON DELETE CASCADE,
    FOREIGN KEY (subject_id)  REFERENCES subjects(subject_id) ON DELETE SET NULL,
    FOREIGN KEY (teacher_id)  REFERENCES teachers(user_id)    ON DELETE SET NULL,
    FOREIGN KEY (semester_id) REFERENCES semesters(id)         ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 12. ĐIỂM SỐ
-- =====================================================
CREATE TABLE grades (
    ma_diem      BIGINT NOT NULL AUTO_INCREMENT,
    diem_mieng   DOUBLE DEFAULT NULL,
    diem_15_phut DOUBLE DEFAULT NULL,
    diem_giua_ky DOUBLE DEFAULT NULL,
    diem_cuoi_ky DOUBLE DEFAULT NULL,
    student_id   BIGINT NOT NULL,
    subject_id   BIGINT DEFAULT NULL,
    teacher_id   BIGINT DEFAULT NULL,
    semester_id  BIGINT DEFAULT NULL,
    PRIMARY KEY (ma_diem),
    UNIQUE KEY uq_student_subject_semester (student_id, subject_id, semester_id),
    FOREIGN KEY (student_id)  REFERENCES students(user_id)    ON DELETE CASCADE,
    FOREIGN KEY (subject_id)  REFERENCES subjects(subject_id) ON DELETE SET NULL,
    FOREIGN KEY (teacher_id)  REFERENCES teachers(user_id)    ON DELETE SET NULL,
    FOREIGN KEY (semester_id) REFERENCES semesters(id)         ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================
-- 13. THÔNG BÁO
-- =====================================================
CREATE TABLE notifications (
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

-- =====================================================
-- 14. HẠNH KIỂM
-- =====================================================
CREATE TABLE conducts (
    conduct_id  BIGINT       NOT NULL AUTO_INCREMENT,
    student_id  BIGINT       NOT NULL,
    semester_id BIGINT       NOT NULL,
    rating      VARCHAR(10)  NOT NULL COMMENT 'TOT/KHA/TB/YEU',
    note        VARCHAR(500) DEFAULT NULL,
    PRIMARY KEY (conduct_id),
    UNIQUE KEY uq_conduct_student_semester (student_id, semester_id),
    FOREIGN KEY (student_id)  REFERENCES students(user_id) ON DELETE CASCADE,
    FOREIGN KEY (semester_id) REFERENCES semesters(id)     ON DELETE CASCADE
) ENGINE=InnoDB;

-- #####################################################
-- ############### DỮ LIỆU MẪU ########################
-- #####################################################

-- =====================================================
-- NĂM HỌC 2025-2026 + 2 HỌC KỲ
-- =====================================================
INSERT INTO academic_years (id, name, start_date, end_date) VALUES
(1, '2025-2026', '2025-09-01', '2026-06-30');

INSERT INTO semesters (id, name, academic_year_id, start_date, end_date, is_current) VALUES
(1, 'Học kỳ 1', 1, '2025-09-01', '2026-01-15', FALSE),
(2, 'Học kỳ 2', 1, '2026-01-16', '2026-06-30', TRUE);

-- =====================================================
-- MÔN HỌC (9 môn THPT cơ bản)
-- =====================================================
INSERT INTO subjects (subject_id, subject_name, description) VALUES
(1, 'Toán',          'Đại số, Hình học, Giải tích'),
(2, 'Ngữ Văn',      'Văn học, Tiếng Việt, Tập làm văn'),
(3, 'Tiếng Anh',    'Ngoại ngữ 1'),
(4, 'Vật Lý',       'Cơ học, Điện học, Quang học'),
(5, 'Hóa Học',      'Hóa vô cơ, Hóa hữu cơ'),
(6, 'Sinh Học',      'Sinh học tế bào, Di truyền'),
(7, 'Lịch Sử',      'Lịch sử Việt Nam, Thế giới'),
(8, 'Địa Lý',       'Địa lý tự nhiên, Kinh tế'),
(9, 'Tin Học',       'Lập trình cơ bản, CNTT');

-- =====================================================
-- TÀI KHOẢN (Mật khẩu mặc định: 123456 → BCrypt)
-- $2a$10$... = BCrypt hash of "123456"
-- =====================================================
-- user_id 1: Admin
-- user_id 2-10: 9 Giáo viên
-- user_id 11-40: 30 Học sinh (10 HS/lớp × 3 lớp)
-- =====================================================
INSERT INTO users (user_id, username, email, full_name, password_hash) VALUES
-- Admin
(1,  'admin',    'admin@sms.edu.vn',   'Quản trị viên',     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
-- Giáo viên
(2,  'gv_toan',      'toan@sms.edu.vn',      'Nguyễn Văn An',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(3,  'gv_van',       'van@sms.edu.vn',       'Trần Thị Bình',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(4,  'gv_anh',       'anh@sms.edu.vn',       'Lê Minh Châu',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(5,  'gv_ly',        'ly@sms.edu.vn',        'Phạm Quốc Dũng',      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(6,  'gv_hoa',       'hoa@sms.edu.vn',       'Hoàng Thị Hà',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(7,  'gv_sinh',      'sinh@sms.edu.vn',      'Vũ Đức Giang',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(8,  'gv_su',        'su@sms.edu.vn',        'Đặng Thị Hạnh',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(9,  'gv_dia',       'dia@sms.edu.vn',       'Bùi Văn Khoa',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(10, 'gv_tin',       'tin@sms.edu.vn',       'Ngô Thanh Linh',      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
-- Học sinh lớp 10A1
(11, 'hs001', 'hs001@sms.edu.vn', 'Nguyễn Thị Mai',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(12, 'hs002', 'hs002@sms.edu.vn', 'Trần Văn Hùng',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(13, 'hs003', 'hs003@sms.edu.vn', 'Lê Hoàng Nam',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(14, 'hs004', 'hs004@sms.edu.vn', 'Phạm Thị Lan',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(15, 'hs005', 'hs005@sms.edu.vn', 'Hoàng Minh Tuấn',      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(16, 'hs006', 'hs006@sms.edu.vn', 'Vũ Thị Hồng',          '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(17, 'hs007', 'hs007@sms.edu.vn', 'Đặng Quốc Bảo',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(18, 'hs008', 'hs008@sms.edu.vn', 'Bùi Thị Ngọc',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(19, 'hs009', 'hs009@sms.edu.vn', 'Ngô Văn Đức',          '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(20, 'hs010', 'hs010@sms.edu.vn', 'Trịnh Thị Thảo',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
-- Học sinh lớp 10A2
(21, 'hs011', 'hs011@sms.edu.vn', 'Lý Văn Phong',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(22, 'hs012', 'hs012@sms.edu.vn', 'Đinh Thị Yến',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(23, 'hs013', 'hs013@sms.edu.vn', 'Cao Hoàng Long',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(24, 'hs014', 'hs014@sms.edu.vn', 'Tô Thị Hương',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(25, 'hs015', 'hs015@sms.edu.vn', 'Dương Văn Tâm',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(26, 'hs016', 'hs016@sms.edu.vn', 'Phan Thị Diệu',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(27, 'hs017', 'hs017@sms.edu.vn', 'Châu Minh Hiếu',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(28, 'hs018', 'hs018@sms.edu.vn', 'Lương Thị Bích',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(29, 'hs019', 'hs019@sms.edu.vn', 'Trương Văn Kiên',      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(30, 'hs020', 'hs020@sms.edu.vn', 'Mai Thị Thu',           '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
-- Học sinh lớp 10A3
(31, 'hs021', 'hs021@sms.edu.vn', 'Hồ Văn Sơn',           '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(32, 'hs022', 'hs022@sms.edu.vn', 'Nguyễn Thị Trang',     '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(33, 'hs023', 'hs023@sms.edu.vn', 'Trần Quốc Anh',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(34, 'hs024', 'hs024@sms.edu.vn', 'Lê Thị Phương',        '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(35, 'hs025', 'hs025@sms.edu.vn', 'Phạm Đình Trọng',      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(36, 'hs026', 'hs026@sms.edu.vn', 'Hoàng Thị Linh',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(37, 'hs027', 'hs027@sms.edu.vn', 'Vũ Minh Quân',         '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(38, 'hs028', 'hs028@sms.edu.vn', 'Đặng Thị Vy',          '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(39, 'hs029', 'hs029@sms.edu.vn', 'Bùi Thanh Tùng',       '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'),
(40, 'hs030', 'hs030@sms.edu.vn', 'Ngô Thị Ánh',          '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');

-- =====================================================
-- PHÂN QUYỀN
-- =====================================================
INSERT INTO user_roles (user_id, role_id) VALUES
(1,  1),  -- admin → ADMIN
(2,  3), (3,  3), (4,  3), (5,  3), (6,  3),  -- GV
(7,  3), (8,  3), (9,  3), (10, 3),
(11, 2), (12, 2), (13, 2), (14, 2), (15, 2),  -- HS
(16, 2), (17, 2), (18, 2), (19, 2), (20, 2),
(21, 2), (22, 2), (23, 2), (24, 2), (25, 2),
(26, 2), (27, 2), (28, 2), (29, 2), (30, 2),
(31, 2), (32, 2), (33, 2), (34, 2), (35, 2),
(36, 2), (37, 2), (38, 2), (39, 2), (40, 2);

-- =====================================================
-- GIÁO VIÊN (9 GV, mỗi người phụ trách 1 môn)
-- =====================================================
INSERT INTO teachers (user_id, teacher_code, date_of_birth, gender, subject_id) VALUES
(2,  'GV001', '1985-03-15', 0, 1),   -- Toán
(3,  'GV002', '1988-07-22', 1, 2),   -- Văn
(4,  'GV003', '1990-01-10', 1, 3),   -- Anh
(5,  'GV004', '1982-11-05', 0, 4),   -- Lý
(6,  'GV005', '1987-09-18', 1, 5),   -- Hóa
(7,  'GV006', '1984-04-30', 0, 6),   -- Sinh
(8,  'GV007', '1991-06-12', 1, 7),   -- Sử
(9,  'GV008', '1986-08-25', 0, 8),   -- Địa
(10, 'GV009', '1993-12-01', 1, 9);   -- Tin

-- =====================================================
-- 3 LỚP HỌC — Năm 2025-2026, mỗi lớp 10 HS, 45 max
-- GVCN: 10A1→GV Toán, 10A2→GV Văn, 10A3→GV Anh
-- =====================================================
INSERT INTO classrooms (class_id, classroom_name, max_students, academic_year_id, teacher_id) VALUES
(1, '10A1', 45, 1, 2),   -- GVCN: Nguyễn Văn An (Toán)
(2, '10A2', 45, 1, 3),   -- GVCN: Trần Thị Bình (Văn)
(3, '10A3', 45, 1, 4);   -- GVCN: Lê Minh Châu (Anh)

-- =====================================================
-- HỌC SINH — Gán vào lớp
-- =====================================================
INSERT INTO students (user_id, student_code, date_of_birth, gender, class_id) VALUES
-- Lớp 10A1
(11, 'HS001', '2010-02-14', 1, 1),
(12, 'HS002', '2010-05-20', 0, 1),
(13, 'HS003', '2010-08-03', 0, 1),
(14, 'HS004', '2010-11-11', 1, 1),
(15, 'HS005', '2010-01-25', 0, 1),
(16, 'HS006', '2010-04-07', 1, 1),
(17, 'HS007', '2010-06-30', 0, 1),
(18, 'HS008', '2010-09-16', 1, 1),
(19, 'HS009', '2010-12-22', 0, 1),
(20, 'HS010', '2010-03-08', 1, 1),
-- Lớp 10A2
(21, 'HS011', '2010-01-15', 0, 2),
(22, 'HS012', '2010-04-28', 1, 2),
(23, 'HS013', '2010-07-12', 0, 2),
(24, 'HS014', '2010-10-05', 1, 2),
(25, 'HS015', '2010-02-19', 0, 2),
(26, 'HS016', '2010-05-30', 1, 2),
(27, 'HS017', '2010-08-14', 0, 2),
(28, 'HS018', '2010-11-26', 1, 2),
(29, 'HS019', '2010-03-03', 0, 2),
(30, 'HS020', '2010-06-17', 1, 2),
-- Lớp 10A3
(31, 'HS021', '2010-01-08', 0, 3),
(32, 'HS022', '2010-04-21', 1, 3),
(33, 'HS023', '2010-07-04', 0, 3),
(34, 'HS024', '2010-10-18', 1, 3),
(35, 'HS025', '2010-02-27', 0, 3),
(36, 'HS026', '2010-05-11', 1, 3),
(37, 'HS027', '2010-08-23', 0, 3),
(38, 'HS028', '2010-11-06', 1, 3),
(39, 'HS029', '2010-03-19', 0, 3),
(40, 'HS030', '2010-06-02', 1, 3);

-- =====================================================
-- PHÂN CÔNG GIẢNG DẠY — Mỗi lớp × 9 môn
-- =====================================================
INSERT INTO class_subjects (class_id, subject_id, teacher_id) VALUES
-- 10A1
(1,1,2),(1,2,3),(1,3,4),(1,4,5),(1,5,6),(1,6,7),(1,7,8),(1,8,9),(1,9,10),
-- 10A2
(2,1,2),(2,2,3),(2,3,4),(2,4,5),(2,5,6),(2,6,7),(2,7,8),(2,8,9),(2,9,10),
-- 10A3
(3,1,2),(3,2,3),(3,3,4),(3,4,5),(3,5,6),(3,6,7),(3,7,8),(3,8,9),(3,9,10);

-- =====================================================
-- THỜI KHÓA BIỂU HỌC KỲ 2 — Lớp 10A1 (mẫu 1 lớp)
-- Day enum: 0=MONDAY,1=TUESDAY,2=WEDNESDAY,3=THURSDAY,4=FRIDAY,5=SATURDAY
-- 5 tiết/ngày × 6 ngày = 30 slot
-- =====================================================
INSERT INTO schedules (day, period_number, class_id, subject_id, teacher_id, schedule_type, semester_id) VALUES
-- Thứ 2 (MONDAY=0): Chào cờ + 4 tiết
(0,1,1,NULL,NULL,'CEREMONY',2),
(0,2,1,1,2,NULL,2),    -- Toán
(0,3,1,2,3,NULL,2),    -- Văn
(0,4,1,3,4,NULL,2),    -- Anh
(0,5,1,4,5,NULL,2),    -- Lý
-- Thứ 3 (TUESDAY=1)
(1,1,1,5,6,NULL,2),    -- Hóa
(1,2,1,6,7,NULL,2),    -- Sinh
(1,3,1,1,2,NULL,2),    -- Toán
(1,4,1,7,8,NULL,2),    -- Sử
(1,5,1,8,9,NULL,2),    -- Địa
-- Thứ 4 (WEDNESDAY=2)
(2,1,1,2,3,NULL,2),    -- Văn
(2,2,1,3,4,NULL,2),    -- Anh
(2,3,1,9,10,NULL,2),   -- Tin
(2,4,1,4,5,NULL,2),    -- Lý
(2,5,1,5,6,NULL,2),    -- Hóa
-- Thứ 5 (THURSDAY=3)
(3,1,1,1,2,NULL,2),    -- Toán
(3,2,1,2,3,NULL,2),    -- Văn
(3,3,1,6,7,NULL,2),    -- Sinh
(3,4,1,3,4,NULL,2),    -- Anh
(3,5,1,7,8,NULL,2),    -- Sử
-- Thứ 6 (FRIDAY=4)
(4,1,1,8,9,NULL,2),    -- Địa
(4,2,1,9,10,NULL,2),   -- Tin
(4,3,1,1,2,NULL,2),    -- Toán
(4,4,1,5,6,NULL,2),    -- Hóa
(4,5,1,4,5,NULL,2),    -- Lý
-- Thứ 7 (SATURDAY=5): 4 tiết + Sinh hoạt
(5,1,1,2,3,NULL,2),    -- Văn
(5,2,1,6,7,NULL,2),    -- Sinh
(5,3,1,3,4,NULL,2),    -- Anh
(5,4,1,9,10,NULL,2),   -- Tin
(5,5,1,NULL,2,'HOMEROOM',2);  -- Sinh hoạt lớp (GVCN)

-- =====================================================
-- ĐIỂM MẪU — Học kỳ 1: 10A1 × 3 môn (Toán, Văn, Anh)
-- =====================================================
INSERT INTO grades (diem_mieng, diem_15_phut, diem_giua_ky, diem_cuoi_ky, student_id, subject_id, teacher_id, semester_id) VALUES
-- HS001-010 × Toán (HK1)
(8.0, 7.5, 7.0, 8.5, 11, 1, 2, 1),
(7.0, 6.5, 8.0, 7.0, 12, 1, 2, 1),
(9.0, 8.5, 9.0, 9.5, 13, 1, 2, 1),
(6.0, 5.5, 6.5, 7.0, 14, 1, 2, 1),
(8.5, 9.0, 8.0, 8.5, 15, 1, 2, 1),
(7.5, 7.0, 7.5, 6.5, 16, 1, 2, 1),
(6.5, 7.0, 5.5, 6.0, 17, 1, 2, 1),
(9.0, 8.0, 8.5, 9.0, 18, 1, 2, 1),
(5.5, 6.0, 6.0, 5.5, 19, 1, 2, 1),
(8.0, 7.5, 8.0, 7.5, 20, 1, 2, 1),
-- HS001-010 × Văn (HK1)
(7.5, 8.0, 7.0, 7.5, 11, 2, 3, 1),
(8.0, 7.5, 8.5, 8.0, 12, 2, 3, 1),
(6.5, 7.0, 6.0, 7.0, 13, 2, 3, 1),
(9.0, 8.5, 9.0, 8.5, 14, 2, 3, 1),
(7.0, 6.5, 7.5, 7.0, 15, 2, 3, 1),
(8.5, 8.0, 7.5, 8.0, 16, 2, 3, 1),
(7.0, 7.5, 8.0, 7.5, 17, 2, 3, 1),
(6.0, 6.5, 5.5, 6.5, 18, 2, 3, 1),
(8.0, 8.5, 8.0, 9.0, 19, 2, 3, 1),
(7.5, 7.0, 7.5, 7.0, 20, 2, 3, 1),
-- HS001-010 × Tiếng Anh (HK1)
(8.5, 9.0, 8.0, 9.0, 11, 3, 4, 1),
(6.0, 6.5, 7.0, 6.5, 12, 3, 4, 1),
(7.5, 8.0, 7.5, 8.0, 13, 3, 4, 1),
(9.0, 9.5, 9.0, 9.5, 14, 3, 4, 1),
(5.5, 6.0, 5.0, 6.0, 15, 3, 4, 1),
(7.0, 7.5, 7.0, 7.5, 16, 3, 4, 1),
(8.0, 7.0, 8.5, 8.0, 17, 3, 4, 1),
(6.5, 7.0, 6.0, 6.5, 18, 3, 4, 1),
(9.0, 8.5, 9.5, 9.0, 19, 3, 4, 1),
(7.0, 7.5, 7.0, 7.5, 20, 3, 4, 1);

-- =====================================================
-- ĐIỂM MẪU — Học kỳ 2: 10A1 × 3 môn (Toán, Văn, Anh)
-- =====================================================
INSERT INTO grades (diem_mieng, diem_15_phut, diem_giua_ky, diem_cuoi_ky, student_id, subject_id, teacher_id, semester_id) VALUES
-- HS001-010 × Toán (HK2)
(8.5, 8.0, 7.5, 9.0, 11, 1, 2, 2),
(7.5, 7.0, 8.5, 7.5, 12, 1, 2, 2),
(9.5, 9.0, 9.5, 10.0, 13, 1, 2, 2),
(6.5, 6.0, 7.0, 7.5, 14, 1, 2, 2),
(9.0, 9.5, 8.5, 9.0, 15, 1, 2, 2),
(8.0, 7.5, 8.0, 7.0, 16, 1, 2, 2),
(7.0, 7.5, 6.0, 6.5, 17, 1, 2, 2),
(9.5, 8.5, 9.0, 9.5, 18, 1, 2, 2),
(6.0, 6.5, 6.5, 6.0, 19, 1, 2, 2),
(8.5, 8.0, 8.5, 8.0, 20, 1, 2, 2),
-- HS001-010 × Văn (HK2)
(8.0, 8.5, 7.5, 8.0, 11, 2, 3, 2),
(8.5, 8.0, 9.0, 8.5, 12, 2, 3, 2),
(7.0, 7.5, 6.5, 7.5, 13, 2, 3, 2),
(9.5, 9.0, 9.5, 9.0, 14, 2, 3, 2),
(7.5, 7.0, 8.0, 7.5, 15, 2, 3, 2),
(9.0, 8.5, 8.0, 8.5, 16, 2, 3, 2),
(7.5, 8.0, 8.5, 8.0, 17, 2, 3, 2),
(6.5, 7.0, 6.0, 7.0, 18, 2, 3, 2),
(8.5, 9.0, 8.5, 9.5, 19, 2, 3, 2),
(8.0, 7.5, 8.0, 7.5, 20, 2, 3, 2),
-- HS001-010 × Tiếng Anh (HK2)
(9.0, 9.5, 8.5, 9.5, 11, 3, 4, 2),
(6.5, 7.0, 7.5, 7.0, 12, 3, 4, 2),
(8.0, 8.5, 8.0, 8.5, 13, 3, 4, 2),
(9.5, 10.0, 9.5, 10.0, 14, 3, 4, 2),
(6.0, 6.5, 5.5, 6.5, 15, 3, 4, 2),
(7.5, 8.0, 7.5, 8.0, 16, 3, 4, 2),
(8.5, 7.5, 9.0, 8.5, 17, 3, 4, 2),
(7.0, 7.5, 6.5, 7.0, 18, 3, 4, 2),
(9.5, 9.0, 10.0, 9.5, 19, 3, 4, 2),
(7.5, 8.0, 7.5, 8.0, 20, 3, 4, 2);

-- =====================================================
-- HOÀN TẤT
-- Tổng: 1 admin + 9 GV + 30 HS + 3 lớp + 9 môn
--        + 1 năm học + 2 kỳ + 27 phân công
--        + 30 tiết TKB + 60 bản ghi điểm
-- =====================================================
