-- Additive local/dev demo seed for the SMS database.
-- Requires the schema and base rows from database.sql.
-- This file does not drop tables or modify existing users, classes, schedules, or grades.
-- Demo accounts use the existing sample password: 123456.

USE sms;
START TRANSACTION;

SET @demo_password_hash = '$2a$10$t47PnblzAfk2zpbPaLGFveeCWT1aiS2w5eHjejNp5.I4VMS8vuQNK';

-- Three additional demo teachers for Mathematics, Literature, and English.
INSERT INTO users (user_id, username, email, full_name, password_hash)
SELECT d.user_id, d.username, d.email, d.full_name, @demo_password_hash
FROM (
    SELECT 9001 AS user_id, 'demo_teacher_01' AS username, 'demo_teacher_01@sms.local' AS email, 'Giáo viên mẫu 01' AS full_name
    UNION ALL SELECT 9002, 'demo_teacher_02', 'demo_teacher_02@sms.local', 'Giáo viên mẫu 02'
    UNION ALL SELECT 9003, 'demo_teacher_03', 'demo_teacher_03@sms.local', 'Giáo viên mẫu 03'
) AS d
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.user_id = d.user_id OR u.username = d.username);

-- Thirty additional demo students, split evenly across three classes.
INSERT INTO users (user_id, username, email, full_name, password_hash)
WITH RECURSIVE seq (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM seq WHERE n < 30
)
SELECT
    9030 + seq.n,
    CONCAT('demo_student_', LPAD(30 + seq.n, 3, '0')),
    CONCAT('demo_student_', LPAD(30 + seq.n, 3, '0'), '@sms.local'),
    CONCAT('Học sinh mẫu ', LPAD(30 + seq.n, 3, '0')),
    @demo_password_hash
FROM seq
WHERE NOT EXISTS (
    SELECT 1 FROM users u
    WHERE u.user_id = 9030 + seq.n
       OR u.username = CONCAT('demo_student_', LPAD(30 + seq.n, 3, '0'))
);

INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id
FROM users u
JOIN roles r ON r.name = 'TEACHER'
WHERE u.username IN ('demo_teacher_01', 'demo_teacher_02', 'demo_teacher_03')
  AND NOT EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = u.user_id AND ur.role_id = r.role_id
  );

INSERT INTO user_roles (user_id, role_id)
SELECT u.user_id, r.role_id
FROM users u
JOIN roles r ON r.name = 'STUDENT'
WHERE u.username BETWEEN 'demo_student_031' AND 'demo_student_060'
  AND NOT EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = u.user_id AND ur.role_id = r.role_id
  );

INSERT INTO teachers (user_id, teacher_code, date_of_birth, gender, subject_id)
SELECT u.user_id, d.teacher_code, d.date_of_birth, d.gender, d.subject_id
FROM (
    SELECT 'demo_teacher_01' AS username, 'DEMO-GV-01' AS teacher_code, '1985-03-15' AS date_of_birth, 0 AS gender, 1 AS subject_id
    UNION ALL SELECT 'demo_teacher_02', 'DEMO-GV-02', '1988-07-22', 1, 2
    UNION ALL SELECT 'demo_teacher_03', 'DEMO-GV-03', '1990-01-10', 1, 3
) AS d
JOIN users u ON u.username = d.username
WHERE NOT EXISTS (SELECT 1 FROM teachers t WHERE t.user_id = u.user_id OR t.teacher_code = d.teacher_code);

INSERT INTO classrooms (class_id, classroom_name, max_students, academic_year_id, teacher_id)
SELECT
    9000 + d.class_number,
    CONCAT('DEMO-11A', d.class_number),
    40,
    ay.id,
    u.user_id
FROM (
    SELECT 1 AS class_number, 'demo_teacher_01' AS teacher_username
    UNION ALL SELECT 2, 'demo_teacher_02'
    UNION ALL SELECT 3, 'demo_teacher_03'
) AS d
JOIN academic_years ay ON ay.name = '2025-2026'
JOIN users u ON u.username = d.teacher_username
WHERE NOT EXISTS (
    SELECT 1 FROM classrooms c
    WHERE c.class_id = 9000 + d.class_number
       OR (c.classroom_name = CONCAT('DEMO-11A', d.class_number) AND c.academic_year_id = ay.id)
);

INSERT INTO students (user_id, student_code, date_of_birth, gender, class_id)
WITH RECURSIVE seq (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM seq WHERE n < 30
)
SELECT
    u.user_id,
    CONCAT('DEMO-HS', LPAD(30 + seq.n, 3, '0')),
    DATE_ADD('2010-01-01', INTERVAL seq.n DAY),
    MOD(seq.n, 2),
    c.class_id
FROM seq
JOIN users u ON u.username = CONCAT('demo_student_', LPAD(30 + seq.n, 3, '0'))
JOIN academic_years ay ON ay.name = '2025-2026'
JOIN classrooms c
  ON c.classroom_name = CONCAT('DEMO-11A', CEIL(seq.n / 10))
 AND c.academic_year_id = ay.id
WHERE NOT EXISTS (
    SELECT 1 FROM students s
    WHERE s.user_id = u.user_id OR s.student_code = CONCAT('DEMO-HS', LPAD(30 + seq.n, 3, '0'))
);

-- Assign all nine existing subjects to each new class.
INSERT INTO class_subjects (class_id, subject_id, teacher_id)
SELECT c.class_id, s.subject_id, teacher_for_subject.user_id
FROM classrooms c
JOIN academic_years ay ON ay.id = c.academic_year_id AND ay.name = '2025-2026'
CROSS JOIN subjects s
JOIN (
    SELECT subject_id, MIN(user_id) AS user_id
    FROM teachers
    GROUP BY subject_id
) AS teacher_for_subject ON teacher_for_subject.subject_id = s.subject_id
WHERE c.classroom_name LIKE 'DEMO-11A%'
  AND NOT EXISTS (
      SELECT 1 FROM class_subjects cs
      WHERE cs.class_id = c.class_id AND cs.subject_id = s.subject_id
  );

-- Five lessons per day from Monday through Saturday for each demo class.
INSERT INTO schedules (day, period_number, class_id, subject_id, teacher_id, schedule_type, semester_id)
WITH
days (day_number) AS (
    SELECT 0 UNION ALL SELECT 1 UNION ALL SELECT 2
    UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
),
periods (period_number) AS (
    SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
),
current_semester AS (
    SELECT id FROM semesters WHERE is_current = TRUE ORDER BY id DESC LIMIT 1
)
SELECT
    days.day_number,
    periods.period_number,
    c.class_id,
    CASE
        WHEN days.day_number = 0 AND periods.period_number = 1 THEN NULL
        ELSE subject_for_slot.subject_id
    END,
    CASE
        WHEN days.day_number = 0 AND periods.period_number = 1 THEN NULL
        ELSE teacher_for_subject.user_id
    END,
    CASE
        WHEN days.day_number = 0 AND periods.period_number = 1 THEN 'CEREMONY'
        ELSE NULL
    END,
    current_semester.id
FROM days
CROSS JOIN periods
JOIN classrooms c ON c.classroom_name LIKE 'DEMO-11A%'
JOIN academic_years ay ON ay.id = c.academic_year_id AND ay.name = '2025-2026'
JOIN current_semester
JOIN subjects subject_for_slot
  ON subject_for_slot.subject_id = MOD(
      days.day_number + periods.period_number + CAST(RIGHT(c.classroom_name, 1) AS UNSIGNED) - 1,
      9
  ) + 1
LEFT JOIN (
    SELECT subject_id, MIN(user_id) AS user_id
    FROM teachers
    GROUP BY subject_id
) AS teacher_for_subject ON teacher_for_subject.subject_id = subject_for_slot.subject_id
WHERE NOT EXISTS (
    SELECT 1 FROM schedules existing
    WHERE existing.class_id = c.class_id
      AND existing.day = days.day_number
      AND existing.period_number = periods.period_number
      AND existing.semester_id = current_semester.id
);

-- Add one current-semester grade row per new student and subject.
INSERT INTO grades (
    diem_mieng, diem_15_phut, diem_giua_ky, diem_cuoi_ky,
    student_id, subject_id, teacher_id, semester_id
)
WITH current_semester AS (
    SELECT id FROM semesters WHERE is_current = TRUE ORDER BY id DESC LIMIT 1
)
SELECT
    ROUND(5 + MOD(s.user_id + subject.subject_id * 7, 51) / 10, 1),
    ROUND(5 + MOD(s.user_id + subject.subject_id * 11, 51) / 10, 1),
    ROUND(5 + MOD(s.user_id + subject.subject_id * 13, 51) / 10, 1),
    ROUND(5 + MOD(s.user_id + subject.subject_id * 17, 51) / 10, 1),
    s.user_id,
    subject.subject_id,
    teacher_for_subject.user_id,
    current_semester.id
FROM students s
JOIN users u ON u.user_id = s.user_id
JOIN subjects subject
JOIN current_semester
LEFT JOIN (
    SELECT subject_id, MIN(user_id) AS user_id
    FROM teachers
    GROUP BY subject_id
) AS teacher_for_subject ON teacher_for_subject.subject_id = subject.subject_id
WHERE u.username BETWEEN 'demo_student_031' AND 'demo_student_060'
  AND NOT EXISTS (
      SELECT 1 FROM grades g
      WHERE g.student_id = s.user_id
        AND g.subject_id = subject.subject_id
        AND g.semester_id = current_semester.id
  );

COMMIT;

SELECT
    (SELECT COUNT(*) FROM students s JOIN users u ON u.user_id = s.user_id WHERE u.username BETWEEN 'demo_student_031' AND 'demo_student_060') AS added_students,
    (SELECT COUNT(*) FROM teachers t JOIN users u ON u.user_id = t.user_id WHERE u.username LIKE 'demo_teacher_%') AS added_teachers,
    (SELECT COUNT(*) FROM classrooms WHERE classroom_name LIKE 'DEMO-11A%') AS added_classes,
    (SELECT COUNT(*) FROM schedules sc JOIN classrooms c ON c.class_id = sc.class_id WHERE c.classroom_name LIKE 'DEMO-11A%') AS demo_schedule_slots,
    (SELECT COUNT(*) FROM grades g JOIN users u ON u.user_id = g.student_id WHERE u.username BETWEEN 'demo_student_031' AND 'demo_student_060') AS demo_grade_rows;
