-- =====================================================
-- MIGRATION: Thêm Năm học & Học kỳ
-- Chạy trên database 'sms'
-- =====================================================

USE sms;

-- =====================================================
-- 1. BẢNG NĂM HỌC (academic_years)
-- =====================================================
CREATE TABLE IF NOT EXISTS academic_years (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    name        VARCHAR(50)  NOT NULL UNIQUE COMMENT 'Tên năm học (VD: 2025-2026)',
    start_date  DATE         DEFAULT NULL COMMENT 'Ngày bắt đầu năm học',
    end_date    DATE         DEFAULT NULL COMMENT 'Ngày kết thúc năm học',
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 2. BẢNG HỌC KỲ (semesters)
-- Mỗi năm học có đúng 2 kỳ (HK1, HK2)
-- =====================================================
CREATE TABLE IF NOT EXISTS semesters (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    name              VARCHAR(50)  NOT NULL COMMENT 'Tên học kỳ (VD: Học kỳ 1, Học kỳ 2)',
    academic_year_id  BIGINT       NOT NULL,
    start_date        DATE         DEFAULT NULL COMMENT 'Ngày bắt đầu học kỳ',
    end_date          DATE         DEFAULT NULL COMMENT 'Ngày kết thúc học kỳ',
    is_current        BOOLEAN      DEFAULT FALSE COMMENT 'Kỳ đang hoạt động',
    PRIMARY KEY (id),
    UNIQUE KEY uq_semester_year (name, academic_year_id),
    FOREIGN KEY (academic_year_id) REFERENCES academic_years(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- 3. THÊM semester_id VÀO BẢNG schedules
-- =====================================================
ALTER TABLE schedules ADD COLUMN semester_id BIGINT DEFAULT NULL;
ALTER TABLE schedules ADD FOREIGN KEY fk_schedule_semester (semester_id) REFERENCES semesters(id) ON DELETE SET NULL;

-- =====================================================
-- 4. THÊM semester_id VÀO BẢNG grades
-- =====================================================
ALTER TABLE grades ADD COLUMN semester_id BIGINT DEFAULT NULL;
ALTER TABLE grades ADD FOREIGN KEY fk_grade_semester (semester_id) REFERENCES semesters(id) ON DELETE SET NULL;

-- Đổi unique constraint: cho phép HS có điểm cùng môn ở nhiều kỳ
ALTER TABLE grades DROP INDEX uq_student_subject;
ALTER TABLE grades ADD UNIQUE KEY uq_student_subject_semester (student_id, subject_id, semester_id);

-- =====================================================
-- 5. MIGRATE DỮ LIỆU CŨ (nếu có)
-- Tạo năm học + học kỳ mặc định, gán dữ liệu cũ vào đó
-- =====================================================
INSERT IGNORE INTO academic_years (id, name, start_date, end_date)
VALUES (1, '2025-2026', '2025-09-01', '2026-06-30');

INSERT IGNORE INTO semesters (id, name, academic_year_id, start_date, end_date, is_current)
VALUES
(1, 'Học kỳ 1', 1, '2025-09-01', '2026-01-15', FALSE),
(2, 'Học kỳ 2', 1, '2026-01-16', '2026-06-30', TRUE);

-- Gán dữ liệu cũ vào HK1 mặc định
UPDATE schedules SET semester_id = 1 WHERE semester_id IS NULL;
UPDATE grades SET semester_id = 1 WHERE semester_id IS NULL;
