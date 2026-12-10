-- =====================================================
-- MIGRATION: Gắn dữ liệu mồ côi vào Học kỳ 1 — Năm 2025-2026
-- Chạy trên database live (sms)
-- =====================================================

USE sms;

-- Bước 1: Tạo năm học nếu chưa có
-- Tìm xem đã có năm 2025-2026 chưa
SET @year_id = (SELECT id FROM academic_years WHERE name = '2025-2026' LIMIT 1);

-- Nếu chưa có → tạo mới
INSERT INTO academic_years (name, start_date, end_date)
SELECT '2025-2026', '2025-09-01', '2026-06-30'
FROM DUAL
WHERE @year_id IS NULL;

-- Lấy lại ID (dù mới tạo hay đã có)
SET @year_id = (SELECT id FROM academic_years WHERE name = '2025-2026' LIMIT 1);

-- Bước 2: Tạo Học kỳ 1 nếu chưa có
SET @sem_id = (SELECT id FROM semesters WHERE name = 'Học kỳ 1' AND academic_year_id = @year_id LIMIT 1);

INSERT INTO semesters (name, academic_year_id, start_date, end_date, is_current)
SELECT 'Học kỳ 1', @year_id, '2025-09-01', '2026-01-15', FALSE
FROM DUAL
WHERE @sem_id IS NULL;

SET @sem_id = (SELECT id FROM semesters WHERE name = 'Học kỳ 1' AND academic_year_id = @year_id LIMIT 1);

-- Bước 3: Gắn lớp học mồ côi → năm 2025-2026
UPDATE classrooms
SET    academic_year_id = @year_id
WHERE  academic_year_id IS NULL;

-- Bước 4: Gắn TKB mồ côi → Học kỳ 1
UPDATE schedules
SET    semester_id = @sem_id
WHERE  semester_id IS NULL;

-- Bước 5: Gắn điểm mồ côi → Học kỳ 1
UPDATE grades
SET    semester_id = @sem_id
WHERE  semester_id IS NULL;

-- Kiểm tra kết quả — tất cả phải = 0
SELECT 'classrooms' AS `bang`, COUNT(*) AS `con_mo_coi` FROM classrooms WHERE academic_year_id IS NULL
UNION ALL
SELECT 'schedules',  COUNT(*) FROM schedules WHERE semester_id IS NULL
UNION ALL
SELECT 'grades',     COUNT(*) FROM grades    WHERE semester_id IS NULL;

SELECT CONCAT('Đã gắn vào năm: ', @year_id, ' — HK1 id: ', @sem_id) AS ket_qua;
