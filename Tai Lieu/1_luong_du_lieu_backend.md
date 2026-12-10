# Phần 1: Luồng Đi Dữ Liệu — Backend

## Mục lục
1. [Kiến trúc tổng quan](#1-kiến-trúc-tổng-quan)
2. [Luồng xác thực (Authentication)](#2-luồng-xác-thực-authentication)
3. [Luồng Admin quản trị](#3-luồng-admin-quản-trị)
4. [Luồng Student](#4-luồng-student)
5. [Luồng Teacher](#5-luồng-teacher)
6. [Luồng Upload Avatar](#6-luồng-upload-avatar)
7. [Cơ chế phân quyền & bảo mật](#7-cơ-chế-phân-quyền--bảo-mật)
8. [Cơ chế xử lý lỗi tập trung](#8-cơ-chế-xử-lý-lỗi-tập-trung)

---

## 1. Kiến trúc tổng quan

Dự án sử dụng kiến trúc **Layered Architecture (4 tầng)** theo mô hình Spring Boot chuẩn:

```mermaid
graph TD
    A["🌐 Frontend (React)"] -->|"HTTP Request + JWT Token"| B["🔐 Security Filter Chain"]
    B -->|"Xác thực JWT → Authentication"| C["🎯 Controller Layer"]
    C -->|"Gọi method"| D["⚙️ Service Layer"]
    D -->|"Query/Save"| E["📦 Repository Layer (JPA)"]
    E -->|"SQL"| F["🗄️ MySQL Database"]
    D -->|"Entity ↔ DTO"| G["🔄 Mapper Layer (MapStruct)"]
    G -->|"DTO Response"| C
    C -->|"JSON Response"| A
```

### Mô tả từng tầng

| Tầng | Package | Vai trò | Files chính |
|------|---------|---------|-------------|
| **Controller** | `controllers/` | Nhận HTTP request, validate input, gọi Service, trả response | [AdminController.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/controllers/AdminController.java), [AuthenticationController.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/controllers/AuthenticationController.java), [StudentController.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/controllers/StudentController.java), [TeacherController.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/controllers/TeacherController.java) |
| **Service** | `services/` | Xử lý logic nghiệp vụ, kiểm tra quyền, validate business rules | [AuthenticationService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/auth/AuthenticationService.java), [AdminService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/admin/AdminService.java), [StudentService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/student/StudentService.java), [TeacherService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/teacher/TeacherService.java) |
| **Mapper** | `mapper/` | Chuyển đổi Entity ↔ DTO (MapStruct) | [UserMapper.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/mapper/UserMapper.java) |
| **Repository** | `repositories/` | Truy vấn database qua Spring Data JPA | 10 repository interfaces |
| **Entity** | `entities/` | Ánh xạ bảng DB → Java Object (JPA/Hibernate) | 11 entity classes |
| **DTO** | `dtos/` | Đối tượng truyền dữ liệu (Request/Response) | 10 request + 9 response DTOs |

### Quan hệ Entity chính

```mermaid
erDiagram
    User ||--o{ UserRole : has
    UserRole }o--|| Role : references
    User ||--o| Student : "1-1 via MapsId"
    User ||--o| Teacher : "1-1 via MapsId"
    Student }o--o| Classroom : belongs_to
    Teacher }o--o| Subject : teaches
    Classroom ||--o| Teacher : "homeroom teacher"
    Classroom ||--o{ Student : has_students
    Classroom ||--o{ Schedule : has_schedules
    Classroom ||--o{ ClassSubjectTeacher : has_assignments
    Schedule }o--o| Teacher : taught_by
    Schedule }o--o| Subject : of_subject
    Grade }o--|| Student : scored_by
    Grade }o--o| Subject : for_subject
    Grade }o--o| Teacher : entered_by
    ClassSubjectTeacher }o--|| Subject : of_subject
    ClassSubjectTeacher }o--o| Teacher : assigned_to
```

---

## 2. Luồng xác thực (Authentication)

### 2.1. Đăng ký tài khoản (`POST /register`)

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Ctrl as AuthenticationController
    participant Svc as AuthenticationService
    participant Mapper as UserMapper
    participant Repo as Repositories
    participant DB as MySQL

    FE->>Ctrl: POST /register {username, password, email, role, fullName}
    Note over Ctrl: @Valid RegisterRequest → validate input
    Ctrl->>Svc: register(request)
    
    Svc->>Repo: repo.existsByUsername(username)
    Repo->>DB: SELECT count(*) FROM users WHERE username=?
    DB-->>Repo: true/false
    alt Username đã tồn tại
        Svc-->>Ctrl: throw ApiException(USER_EXISTS)
    end
    
    Svc->>Mapper: mapper.toUser(request)
    Note over Mapper: MapStruct: RegisterRequest → User entity
    Svc->>Svc: passwordEncoder.encode(password)
    Note over Svc: BCrypt(10) mã hóa mật khẩu
    
    Svc->>Svc: Xác định Roles enum (STUDENT/TEACHER/ADMIN)
    Svc->>Repo: roleRepository.findByName(roleName)
    alt Role chưa tồn tại
        Svc->>Repo: roleRepository.save(new Role)
    end
    
    Svc->>Svc: Tạo UserRole → gán vào User
    Svc->>Repo: repo.save(user) → savedUser
    Repo->>DB: INSERT INTO users(...)
    
    alt Role = STUDENT
        Svc->>Repo: studentRepository.save(Student{code="STU"+userId})
        Repo->>DB: INSERT INTO students(user_id, student_code)
    else Role = TEACHER
        Svc->>Repo: teacherRepository.save(Teacher{code="TCH"+userId})
        Repo->>DB: INSERT INTO teachers(user_id, teacher_code)
    end
    
    Svc->>Svc: generateToken(user) → JWT HS512
    Svc->>Svc: generateRefreshToken(user) → JWT HS512
    Svc-->>Ctrl: AuthResponse{token, refreshToken, username, fullName, role}
    Ctrl-->>FE: HTTP 201 {code: 1000, data: AuthResponse}
```

**Chi tiết biến đổi dữ liệu:**

| Bước | Input | Output | Method |
|------|-------|--------|--------|
| 1. Nhận request | `RegisterRequest{username, password, email, role, fullName}` | Validated DTO | `@Valid` annotation |
| 2. Map sang Entity | `RegisterRequest` | `User{username, email, fullName}` | `UserMapper.toUser()` |
| 3. Mã hóa password | `"123456"` | `"$2a$10$..."` (60 chars) | `BCryptPasswordEncoder.encode()` |
| 4. Tạo Role | `"STUDENT"` string | `Roles.STUDENT` enum → `Role` entity | `Roles.valueOf()` |
| 5. Lưu User | `User` entity | `User` + auto-generated `userId` | `userRepository.save()` |
| 6. Tạo profile | `savedUser` | `Student{code="STU5"}` hoặc `Teacher{code="TCH5"}` | `studentRepository.save()` |
| 7. Tạo JWT | `User` entity | `"eyJhbGci..."` (JWT string) | `signJwt()` với HS512 |

### 2.2. Đăng nhập (`POST /login`)

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Svc as AuthenticationService
    participant DB as MySQL

    FE->>Svc: login({username, password})
    
    Svc->>DB: Tìm by username
    alt Không tìm thấy
        Svc->>DB: Tìm by studentCode (STUxxx)
        alt Không tìm thấy
            Svc->>DB: Tìm by teacherCode (TCHxxx)
            alt Vẫn không tìm thấy
                Svc-->>FE: throw USER_NOT_FOUND
            end
        end
    end
    
    Svc->>Svc: passwordEncoder.matches(input, hash)
    alt Sai mật khẩu
        Svc-->>FE: throw INVALID_PASSWORD
    end
    
    Svc->>Svc: generateToken(user) + generateRefreshToken(user)
    Svc-->>FE: AuthResponse{token, refreshToken, username, fullName, role, avatarUrl}
```

**3 cách đăng nhập:** Hệ thống hỗ trợ đăng nhập bằng:
1. **Username** → `userRepository.findByUsername()`
2. **Mã học sinh** (VD: `STU5`) → `studentRepository.findByStudentCode()` → `.map(Student::getUser)`
3. **Mã giáo viên** (VD: `TCH3`) → `teacherRepository.findByTeacherCode()` → `.map(Teacher::getUser)`

### 2.3. Refresh Token (`POST /refresh-token`)

```
Frontend gửi: {refreshToken: "eyJhbGci..."}
   ↓
JWSObject.parse(refreshTokenStr)           ← Parse JWT string
   ↓
jwsObject.verify(MACVerifier(signerKey))   ← Xác thực chữ ký HS512
   ↓
Kiểm tra expirationTime > now              ← Token còn hạn?
   ↓
Kiểm tra claim "type" == "refresh"         ← Đúng loại token?
   ↓
userId = claims.getSubject()               ← Lấy userId từ sub
   ↓
repo.findById(userId)                      ← Tìm User trong DB
   ↓
generateToken(user) + generateRefreshToken(user)  ← Cặp token mới
   ↓
Trả về AuthResponse với token mới
```

### 2.4. JWT Token Structure

**Access Token** chứa:
```json
{
  "sub": "5",              // userId (dùng trong Authentication.getName())
  "iss": "yangd",
  "iat": 1712900000,
  "exp": 1712903600,       // hết hạn theo phút
  "id": 5,                 // userId
  "username": "nguyenvana",
  "role": "STUDENT",       // dùng cho phân quyền
  "type": "access"         // phân biệt với refresh token
}
```

**Refresh Token** chứa:
```json
{
  "sub": "5",
  "iss": "yangd",
  "iat": 1712900000,
  "exp": 1712986400,       // hết hạn theo giờ (dài hơn)
  "type": "refresh"        // KHÔNG chứa role/username
}
```

---

## 3. Luồng Admin quản trị

### 3.1. Tạo lịch học (`POST /admin/schedules`)

Đây là luồng phức tạp nhất, có nhiều bước kiểm tra:

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Ctrl as AdminController
    participant Svc as AdminService
    participant Mapper as UserMapper
    participant Repos as Repositories
    participant DB as MySQL

    FE->>Ctrl: POST /admin/schedules {classId, teacherId, subjectId, day, period, scheduleType}
    Note over Ctrl: JWT → SecurityFilterChain → hasRole("ADMIN") ✓
    Ctrl->>Svc: createSchedule(ScheduleRequest)
    
    Note over Svc: Bước 1: Tìm Classroom
    Svc->>Repos: classroomRepository.findById(classId)
    alt Không tồn tại
        Svc-->>Ctrl: throw CLASSROOM_NOT_FOUND
    end
    
    Note over Svc: Bước 2: Tìm Teacher (nullable)
    alt teacherId != null
        Svc->>Repos: teacherRepository.findById(teacherId)
        alt Không tồn tại
            Svc-->>Ctrl: throw TEACHER_NOT_FOUND
        end
    end
    
    Note over Svc: Bước 3: Parse Day enum
    Svc->>Svc: Day.valueOf(request.getDay())
    
    Note over Svc: Bước 4: Kiểm tra trùng lịch LỚP
    Svc->>Repos: findByClassroom_ClassIdAndDayAndPeriod(classId, day, period)
    alt Trùng lịch lớp
        Svc-->>Ctrl: throw SCHEDULE_CLASS_CONFLICT
    end
    
    Note over Svc: Bước 5: Kiểm tra trùng lịch GIÁO VIÊN
    alt teacherId != null
        Svc->>Repos: findByTeacher_IdAndDayAndPeriod(teacherId, day, period)
        alt Trùng lịch GV
            Svc-->>Ctrl: throw SCHEDULE_TEACHER_CONFLICT
        end
    end
    
    Note over Svc: Bước 6: Tìm Subject (nullable)
    alt subjectId != null
        Svc->>Repos: subjectRepository.findById(subjectId)
    end
    
    Note over Svc: Bước 7: Tạo Schedule entity
    Svc->>Svc: new Schedule() → set all fields
    Svc->>Repos: scheduleRepository.save(schedule)
    Repos->>DB: INSERT INTO schedules(...)
    
    Svc-->>Ctrl: Schedule entity
    Ctrl->>Mapper: userMapper.toScheduleResponse(schedule)
    Note over Mapper: Schedule → ScheduleResponse{scheduleId, dayOfWeek, period, subject, teacherName, classroomName, ...}
    Ctrl-->>FE: ScheduleResponse JSON
```

### 3.2. Gán giáo viên bộ môn cho lớp (`PUT /admin/classrooms/{classId}/subject/{subjectId}/teacher/{teacherId}`)

```
Request: PUT /admin/classrooms/1/subject/3/teacher/5
   ↓
AdminService.assignSubjectTeacher(1, 3, 5)
   ↓
getClassroomById(1) → Classroom entity     ← Kiểm tra lớp tồn tại
   ↓
getSubjectById(3) → Subject entity          ← Kiểm tra môn tồn tại
   ↓
getTeacherById(5) → Teacher entity          ← Kiểm tra GV tồn tại
   ↓
classSubjectTeacherRepository
  .findByClassroom_ClassIdAndSubject_SubjectId(1, 3)
   ↓
  ├── Nếu đã có → lấy record cũ, update teacher
  └── Nếu chưa → tạo mới ClassSubjectTeacher{classroom, subject, teacher}
   ↓
classSubjectTeacherRepository.save(cst)     ← Upsert pattern
   ↓
Response: {data: "Gán GVBM thành công"}
```

### 3.3. Xóa User (`DELETE /admin/users/{userId}`)

```
AdminService.deleteUser(userId)
   ↓
Kiểm tra userRepository.existsById(userId)
   ↓
studentRepository.findByUser_UserId(userId) → xóa Student trước (FK constraint)
   ↓
teacherRepository.findByUser_UserId(userId) → xóa Teacher trước (FK constraint)
   ↓
userRepository.deleteById(userId)           ← Xóa User + cascade UserRole
```

> [!IMPORTANT]
> **Thứ tự xóa quan trọng:** Phải xóa bảng con (Student/Teacher) trước khi xóa bảng cha (User) để tránh vi phạm Foreign Key constraint.

---

## 4. Luồng Student

### 4.1. Xem bảng điểm (`GET /students/grades`)

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Filter as JWT Security Filter
    participant Ctrl as StudentController
    participant Svc as StudentService
    participant Repo as GradeRepository
    participant DB as MySQL

    FE->>Filter: GET /students/grades + Bearer Token
    Filter->>Filter: Decode JWT → userId=5, role=STUDENT
    Filter->>Ctrl: Authentication{name="5"}
    
    Ctrl->>Ctrl: getUserId(auth) → Long.parseLong("5") = 5L
    Ctrl->>Svc: getGrades(5L)
    
    Svc->>Repo: studentRepository.findByUser_UserId(5L)
    Repo->>DB: SELECT * FROM students WHERE user_id = 5
    Note over Svc: userId → studentId mapping (MapsId)
    
    Svc->>Repo: gradeRepository.findByStudent_Id(studentId)
    Note over Repo: @EntityGraph(attributePaths = {"subject", "teacher"})
    Repo->>DB: SELECT g.*, s.*, t.* FROM grades g<br/>LEFT JOIN subjects s ON g.subject_id = s.subject_id<br/>LEFT JOIN teachers t ON g.teacher_id = t.user_id<br/>WHERE g.student_id = ?
    Note over DB: JOIN FETCH để tránh N+1 query
    
    DB-->>Repo: List<Grade> entities
    Svc-->>Ctrl: List<Grade> entities
    
    Ctrl->>Ctrl: grades.stream().map(userMapper::toGradeResponse)
    Note over Ctrl: MapStruct tự động map:<br/>- grade.student.id → studentId<br/>- grade.student.studentCode → studentCode<br/>- grade.student.user.fullName → studentName<br/>- grade.subject.subjectname → subjectName<br/>- calcAverage(grade) → averageScore
    
    Ctrl-->>FE: List<GradeResponse> JSON
```

**Chi tiết phương thức `calcAverage()` trong [UserMapper](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/mapper/UserMapper.java#L42-L50):**

```java
default Double calcAverage(Grade g) {
    Double oral = g.getOralScore();       // Hệ số 1 → weight 10%
    Double q15  = g.getQuiz15Score();     // Hệ số 1 → weight 10%
    Double mid  = g.getMidtermScore();    // Hệ số 3 → weight 30%
    Double fin  = g.getFinalScore();      // Hệ số 5 → weight 50%
    if (oral == null || q15 == null || mid == null || fin == null) return null;
    double avg = oral * 0.1 + q15 * 0.1 + mid * 0.3 + fin * 0.5;
    return Math.round(avg * 100.0) / 100.0;   // Làm tròn 2 chữ số
}
```

### 4.2. Xem thời khóa biểu (`GET /students/schedule`)

```
JWT → userId = 5
   ↓
StudentService.getSchedule(5)
   ↓
studentRepository.findByUser_UserId(5) → Student entity
   ↓
student.getClassroom() → null?
  ├── null → throw STUDENT_NO_CLASS
  └── Classroom{classId=1}
   ↓
scheduleRepository.findByClassroom_ClassId(1)
  → @EntityGraph({"classroom", "teacher", "subject"})  ← JOIN FETCH 3 bảng
   ↓
List<Schedule> → stream().map(userMapper::toScheduleResponse)
   ↓
ScheduleResponse{scheduleId, dayOfWeek, period, subject, teacherName, classroomName, subjectId, teacherId, classId, scheduleType}
```

> [!TIP]
> **@EntityGraph** được sử dụng ở cả `GradeRepository` và `ScheduleRepository` để **JOIN FETCH** các relation liên quan trong 1 query duy nhất, tránh N+1 problem khi Hibernate lazy-load từng relation riêng lẻ.

---

## 5. Luồng Teacher

### 5.1. Nhập điểm hàng loạt (`POST /teacher/grades?classId=1`)

Đây là chức năng phức tạp nhất của hệ thống:

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Ctrl as TeacherController
    participant Mapper as UserMapper
    participant Svc as TeacherService
    participant Repos as Repositories
    participant DB as MySQL

    FE->>Ctrl: POST /teacher/grades?classId=1<br/>Body: [{studentId:5, oralScore:8, ...}, ...]
    Note over Ctrl: JWT → userId=3, role=TEACHER

    Ctrl->>Ctrl: getUserId(auth) → 3L
    
    Note over Ctrl: Bước Map: Request → Entity
    Ctrl->>Mapper: requests.stream().map(userMapper::toGrade)
    Note over Mapper: EnterGradeRequest{studentId, oralScore, ...}<br/>→ Grade{student.id=studentId, oralScore, ...}
    
    Ctrl->>Svc: inputGrades(3L, 1L, List<Grade>)
    
    Note over Svc: Bước 1: Lấy Teacher + Subject
    Svc->>Repos: teacherRepository.findByUser_UserId(3)
    Note over Svc: teacher.getSubject() → Subject (môn GV dạy)
    
    Note over Svc: Bước 2: Kiểm tra lớp tồn tại
    Svc->>Repos: classroomRepository.findById(1)
    
    Note over Svc: Bước 3: Kiểm tra quyền dạy lớp
    Svc->>Svc: checkTeachingClass(teacher, 1)
    Note over Svc: Check 3 nguồn quyền:<br/>1. GVCN (teacher.classroom.classId == 1)<br/>2. Phân công GVBM (teacher.classSubjects)<br/>3. Có lịch dạy (teacher.schedules)
    
    Note over Svc: Bước 4: Xử lý từng Grade (vòng lặp)
    loop Với mỗi gradeInput trong danh sách
        Svc->>Repos: studentRepository.findById(studentId)
        alt Student không tồn tại
            Svc-->>Ctrl: throw STUDENT_NOT_FOUND
        end
        
        Svc->>Svc: Kiểm tra student.classroom.classId == classId
        alt HS không thuộc lớp này
            Svc-->>Ctrl: throw STUDENT_NOT_IN_CLASS
        end
        
        Svc->>Svc: Tạo Grade entity<br/>{oral, quiz15, mid, final, teacher, subject, student}
        
        Note over Svc: UPSERT Logic
        Svc->>Repos: gradeRepository.findByStudent_IdAndSubject_SubjectId(studentId, subjectId)
        alt Đã có điểm cũ
            Svc->>Svc: grade.setGradeId(existing.getGradeId()) → UPDATE
        else Chưa có
            Note over Svc: gradeId = null → INSERT
        end
        
        Svc->>Repos: gradeRepository.save(grade)
    end
    
    Svc-->>Ctrl: void (thành công)
    Ctrl-->>FE: "Nhập điểm thành công"
```

**Cơ chế UPSERT (Tạo mới hoặc Cập nhật):**

```java
// Nếu đã có điểm cho HS-Môn này → lấy gradeId cũ → JPA sẽ UPDATE
gradeRepository
    .findByStudent_IdAndSubject_SubjectId(student.getId(), subject.getSubjectId())
    .ifPresent(existing -> grade.setGradeId(existing.getGradeId()));

gradeRepository.save(grade); 
// gradeId != null → Hibernate gọi merge() → UPDATE
// gradeId == null → Hibernate gọi persist() → INSERT
```

### 5.2. Kiểm tra quyền dạy lớp (`checkTeachingClass`)

Method [checkTeachingClass](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/teacher/TeacherService.java#L39-L57) kiểm tra 3 nguồn quyền:

```
Teacher muốn thao tác với classId = X
   ↓
Check 1: teacher.getClassroom()?.getClassId() == X ?
  → Là GVCN của lớp → ✅ Cho phép
   ↓
Check 2: teacher.getClassSubjects().stream()
  .anyMatch(cs -> cs.getClassroom().getClassId() == X)
  → Được phân công GVBM cho lớp → ✅ Cho phép
   ↓
Check 3: teacher.getSchedules().stream()
  .anyMatch(s -> s.getClassroom().getClassId() == X)
  → Có lịch dạy lớp → ✅ Cho phép
   ↓
Nếu không thỏa cả 3 → ❌ throw NOT_TEACHING_CLASS
```

### 5.3. Lấy danh sách lớp dạy (`GET /teacher/classrooms`)

[TeacherService.getMyClassrooms()](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/teacher/TeacherService.java#L97-L119) gộp 3 nguồn lớp, loại trùng bằng `LinkedHashMap`:

```
LinkedHashMap<Long, Classroom> classMap = new LinkedHashMap<>();
   ↓
1. Lớp chủ nhiệm → teacher.getClassroom()
   classMap.put(classId, classroom)
   ↓
2. Lớp dạy qua phân công môn → teacher.getClassSubjects()
   for each cs: classMap.putIfAbsent(cs.classroom.classId, cs.classroom)
   ↓
3. Lớp dạy qua lịch → teacher.getSchedules()
   for each s: classMap.putIfAbsent(s.classroom.classId, s.classroom)
   ↓
return new ArrayList<>(classMap.values())  ← Lớp duy nhất, giữ thứ tự
```

> [!NOTE]
> Dùng `LinkedHashMap` + `putIfAbsent` để vừa **loại trùng** vừa **giữ thứ tự ưu tiên** (lớp chủ nhiệm hiển thị trước).

---

## 6. Luồng Upload Avatar

[AvatarController](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/controllers/AvatarController.java) xử lý file upload trực tiếp (không qua Service):

```
POST /avatar/upload + MultipartFile
   ↓
JWT → userId=5
   ↓
userRepository.findById(5) → User entity
   ↓
Tạo thư mục: uploads/avatars/ (nếu chưa có)
   ↓
Tạo filename: "avatar_5_a1b2c3d4.png"
  → Pattern: avatar_{userId}_{UUID 8 ký tự}{extension}
   ↓
Files.copy(file.inputStream, filePath, REPLACE_EXISTING) → Lưu file vật lý
   ↓
user.setAvatarUrl("/avatar/avatar_5_a1b2c3d4.png") → Cập nhật URL trong DB
   ↓
userRepository.save(user)
   ↓
Response: {avatarUrl: "/avatar/avatar_5_a1b2c3d4.png"}

---

GET /avatar/avatar_5_a1b2c3d4.png (Public endpoint)
   ↓
Phục vụ file tĩnh từ uploads/avatars/
   ↓
Content-Type: image/png | image/jpeg | image/gif | image/webp
   ↓
Cache-Control: max-age=86400 (cache 24 giờ)
```

---

## 7. Cơ chế phân quyền & bảo mật

### Security Filter Chain ([SecurityConfig](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/config/SecurityConfig.java))

```mermaid
graph TD
    A["HTTP Request"] --> B{"CORS Filter"}
    B --> C{"JWT Filter<br/>(OAuth2 Resource Server)"}
    C -->|"Có token"| D["JwtDecoder: NimbusJwtDecoder<br/>Algorithm: HS512<br/>Secret: signerKey"]
    C -->|"Không token"| E["Anonymous"]
    D --> F["JwtAuthenticationConverter<br/>claim 'role' → ROLE_xxx"]
    F --> G{"Authorization Check"}
    E --> G
    
    G -->|"/register, /login, /refresh-token"| H["permitAll() ✅"]
    G -->|"/avatar/**"| H
    G -->|"/students/**"| I["hasRole('STUDENT') 🔒"]
    G -->|"/teacher/**"| J["hasRole('TEACHER') 🔒"]
    G -->|"/admin/**"| K["hasRole('ADMIN') 🔒"]
    G -->|"/change-password, /avatar/upload"| L["authenticated() 🔒"]
```

**Luồng xác thực mỗi request:**
```
Request với header: Authorization: Bearer eyJhbGci...
   ↓
1. CorsFilter: Kiểm tra origin (localhost:3000/5173/5174)
   ↓
2. JwtDecoder: Parse + verify chữ ký HS512
   ↓
3. JwtAuthenticationConverter:
   - claim "sub" → Authentication.getName() = userId
   - claim "role" = "STUDENT" → GrantedAuthority = "ROLE_STUDENT"
   ↓
4. Authorization: hasRole("STUDENT") → kiểm tra ROLE_STUDENT
```

---

## 8. Cơ chế xử lý lỗi tập trung

[GlobalExceptionHandle](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/exception/GlobalExceptionHandle.java) xử lý 3 loại exception:

```mermaid
graph TD
    A["Exception phát sinh"] --> B{"Loại exception?"}
    B -->|"ApiException"| C["ErrorCode → {code, message}"]
    B -->|"MethodArgumentNotValidException"| D["Validation error → code 1100"]
    B -->|"RuntimeException (khác)"| E["Uncategorized → code 9999"]
    
    C --> F["HTTP 400 + ApiResponse{code, message}"]
    D --> G["HTTP 400 + ApiResponse{1100, 'Dữ liệu không hợp lệ'}"]
    E --> H["HTTP 500 + ApiResponse{9999, 'Uncategorized exit'}"]
```

**Bảng mã lỗi ([ErrorCode](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/exception/ErrorCode.java)):**

| Code | Tên | Thông báo | Khi nào xảy ra |
|------|-----|-----------|----------------|
| 1001 | USER_EXISTS | User already exists | Đăng ký username trùng |
| 1002 | USER_NOT_FOUND | User not found | Login/tìm user sai |
| 1003 | INVALID_PASSWORD | Mật khẩu hiện tại không đúng | Sai password, token hết hạn |
| 1005 | STUDENT_NOT_FOUND | Student not found | Không tìm thấy HS |
| 1007 | CLASSROOM_NOT_FOUND | Classroom not found | Không tìm thấy lớp |
| 1009 | NOT_TEACHING_CLASS | You are not teaching this class | GV thao tác lớp không dạy |
| 1010 | STUDENT_NO_CLASS | Student has no assigned class | HS chưa có lớp xem TKB |
| 1015 | SCHEDULE_CLASS_CONFLICT | Lớp đã có tiết học vào thời điểm này | Trùng lịch lớp |
| 1016 | SCHEDULE_TEACHER_CONFLICT | Giáo viên đã có lịch dạy vào thời điểm này | Trùng lịch GV |

### Luồng lỗi hoàn chỉnh:

```
Service phát hiện lỗi
   ↓
throw new ApiException(ErrorCode.STUDENT_NOT_FOUND)
   ↓
GlobalExceptionHandle.handlingApiException(exception)
   ↓
errorCode = exception.getErrorCode()  → code=1005, message="Student not found"
   ↓
ApiResponse{code: 1005, message: "Student not found", data: null}
   ↓
ResponseEntity.badRequest().body(response)  → HTTP 400
   ↓
Frontend axios interceptor → error.response.data.message → hiển thị Alert
```

### @Transactional Strategy

| Service | Default | Ghi chú |
|---------|---------|---------|
| `AdminService` | `@Transactional(readOnly = true)` | Các method đọc dùng readOnly, method ghi annotate `@Transactional` riêng |
| `StudentService` | `@Transactional(readOnly = true)` | Chỉ `updateProfile()` là ghi |
| `TeacherService` | `@Transactional(readOnly = true)` | Chỉ `updateProfile()` và `inputGrades()` là ghi |

> [!TIP]
> `readOnly = true` giúp Hibernate **không flush dirty-checking** khi kết thúc transaction, tiết kiệm tài nguyên cho các thao tác chỉ đọc.
