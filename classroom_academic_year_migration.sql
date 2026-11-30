-- =====================================================
-- MIGRATION: Gắn Lớp học thuộc Năm học
-- Chạy trên database 'sms'
-- =====================================================

USE sms;

-- =====================================================
-- 1. THÊM CỘT academic_year_id VÀO BẢNG classrooms
-- =====================================================
ALTER TABLE classrooms ADD COLUMN academic_year_id BIGINT DEFAULT NULL;

-- =====================================================
-- 2. MIGRATE DỮ LIỆU CŨ
-- Gán tất cả lớp hiện tại vào năm học đầu tiên
-- Nếu chưa có năm học nào → tạo mặc định
-- =====================================================
INSERT IGNORE INTO academic_years (id, name, start_date, end_date)
VALUES (1, '2025-2026', '2025-09-01', '2026-06-30');

UPDATE classrooms SET academic_year_id = 1 WHERE academic_year_id IS NULL;

-- =====================================================
-- 3. ĐỔI CONSTRAINT
-- Drop unique cũ (chỉ classroom_name)
-- Thêm unique mới (classroom_name + academic_year_id)
-- =====================================================
ALTER TABLE classrooms DROP INDEX classroom_name;
ALTER TABLE classrooms ADD UNIQUE KEY uq_classroom_year (classroom_name, academic_year_id);

-- =====================================================
-- 4. THÊM FOREIGN KEY
-- =====================================================
ALTER TABLE classrooms ADD FOREIGN KEY fk_classroom_year (academic_year_id) REFERENCES academic_years(id) ON DELETE SET NULL;
