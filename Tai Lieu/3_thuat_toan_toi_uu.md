# Phần 3: Thuật toán & Kỹ thuật xử lý — Tốc độ, Tối ưu, Hiệu quả

## Mục lục
1. [Tổng quan các thuật toán](#1-tổng-quan-các-thuật-toán)
2. [Thuật toán băm mật khẩu BCrypt](#2-thuật-toán-băm-mật-khẩu-bcrypt)
3. [Thuật toán JWT (HS512)](#3-thuật-toán-jwt-hs512)
4. [UPSERT Pattern — Nhập/Cập nhật điểm](#4-upsert-pattern--nhậpcập-nhật-điểm)
5. [Tính điểm trung bình có trọng số](#5-tính-điểm-trung-bình-có-trọng-số)
6. [Loại trùng lớp học bằng LinkedHashMap](#6-loại-trùng-lớp-học-bằng-linkedhashmap)
7. [Kiểm tra quyền dạy lớp — 3 nguồn](#7-kiểm-tra-quyền-dạy-lớp--3-nguồn)
8. [Debounce Search (Frontend)](#8-debounce-search-frontend)
9. [Token Refresh Queue (Frontend)](#9-token-refresh-queue-frontend)
10. [Client-side Filter & Pagination](#10-client-side-filter--pagination)
11. [EntityGraph — Chống N+1 Query](#11-entitygraph--chống-n1-query)
12. [Bảng tổng hợp đánh giá](#12-bảng-tổng-hợp-đánh-giá)
13. [Khuyến nghị cải thiện](#13-khuyến-nghị-cải-thiện)

---

## 1. Tổng quan các thuật toán

```mermaid
mindmap
  root((Thuật toán<br/>trong dự án))
    Bảo mật
      BCrypt Hashing
      JWT HS512 Signing
      RBAC Authorization
    Xử lý dữ liệu
      UPSERT Pattern
      Weighted Average
      Deduplication (LinkedHashMap)
      Multi-source Permission Check
    Frontend
      Debounce Timer
      Token Refresh Queue
      Client-side Filter
      Client-side Pagination
    Tối ưu Database
      EntityGraph (JOIN FETCH)
      Transactional ReadOnly
      Spring Data JPA Derived Query
```

---

## 2. Thuật toán băm mật khẩu BCrypt

**Vị trí:** [SecurityConfig.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/config/SecurityConfig.java#L116-L119), [AuthenticationService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/auth/AuthenticationService.java#L61)

### Thuật toán

```
Input:  "123456" (mật khẩu plaintext)
   ↓
BCrypt(strength=10):
   ↓
1. Tạo random salt 16 bytes
2. Chạy Blowfish key schedule 2^10 = 1024 lần
3. Mã hóa base-64
   ↓
Output: "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
         ↑      ↑  ↑─────────────────────────────────────────────────
         Algo  Cost  Salt + Hash (60 chars)
```

### Đặc điểm

| Tiêu chí | Đánh giá |
|----------|----------|
| **Thuật toán** | BCrypt (Blowfish-based) — chuẩn industry |
| **Strength** | 10 (2^10 = 1024 iterations) |
| **Thời gian hash** | ~100ms/password (trên CPU hiện đại) |
| **Chống brute-force** | ✅ Cost factor — mỗi lần thử mất 100ms → 10 password/giây |
| **Chống rainbow table** | ✅ Random salt mỗi hash khác nhau |
| **So sánh** | `passwordEncoder.matches(input, hash)` — O(1) constant time |
| **Độ tối ưu** | ⭐⭐⭐⭐ (4/5) — Strength 10 hiện vẫn an toàn, có thể nâng lên 12 cho tương lai |

> [!NOTE]
> BCrypt **cố ý chậm** — đây là tính năng bảo mật, không phải nhược điểm. Mỗi lần đăng nhập mất ~100ms để hash, nhưng attacker phải mất hàng năm để brute-force.

---

## 3. Thuật toán JWT (HS512)

**Vị trí:** [AuthenticationService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/auth/AuthenticationService.java#L165-L221)

### Quy trình ký token

```mermaid
graph LR
    subgraph "Tạo JWT (Signing)"
        A["Claims Set<br/>{sub, iss, iat, exp, id, role}"] --> B["JWSHeader<br/>Algorithm: HS512"]
        B --> C["Payload = Base64(Header) + '.' + Base64(Claims)"]
        C --> D["HMAC-SHA512(Payload, SecretKey)"]
        D --> E["JWT = Header.Claims.Signature"]
    end
    
    subgraph "Xác thực JWT (Verification)"
        F["JWT String"] --> G["Extract Header + Claims"]
        G --> H["Tính lại HMAC-SHA512(Header.Claims, SecretKey)"]
        H --> I{"Signature match?"}
        I -->|"Yes"| J["Token hợp lệ ✅"]
        I -->|"No"| K["Token giả mạo ❌"]
    end
```

### Đặc điểm

| Tiêu chí | Đánh giá |
|----------|----------|
| **Thuật toán** | HMAC-SHA512 (đối xứng) |
| **Tốc độ ký** | ~1μs/token — cực nhanh |
| **Tốc độ verify** | ~1μs/verify — O(1) |
| **Kích thước token** | ~300 bytes (Base64) |
| **An toàn** | ✅ HS512 — 512-bit hash, chống collision |
| **Stateless** | ✅ Không cần lưu session trên server |
| **Dual token** | ✅ Access (phút) + Refresh (giờ) |

### So sánh HS512 vs RS256

| | HS512 (dự án này) | RS256 |
|-|-------------------|-------|
| Loại | Đối xứng (secret key) | Bất đối xứng (public/private key) |
| Tốc độ ký | Nhanh hơn ~10x | Chậm hơn |
| Phù hợp | Monolith, 1 server | Microservice, nhiều server |
| Key rotation | Phải đổi 1 key → tất cả invalid | Chỉ đổi private key |

> [!TIP]
> **Đánh giá:** HS512 phù hợp cho dự án monolith này. Nếu mở rộng sang microservice, nên chuyển sang RS256 để các service khác chỉ cần public key để verify.

---

## 4. UPSERT Pattern — Nhập/Cập nhật điểm

**Vị trí:** [TeacherService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/teacher/TeacherService.java#L146-L181)

### Thuật toán

```
Input: List<Grade> grades (N bản ghi)
For each gradeInput:
   ↓
1. findById(studentId)                   → O(1) amortized (primary key lookup)
   ↓
2. validate student.classroom.classId    → O(1) property access
   ↓    
3. findByStudent_IdAndSubject_SubjectId  → O(1) (unique constraint lookup)
   ├── Tìm thấy → grade.setGradeId(existing.gradeId) → UPDATE
   └── Không tìm → gradeId = null → INSERT
   ↓
4. gradeRepository.save(grade)           → O(1) per record
```

### Phân tích

```java
// UPSERT Logic:
gradeRepository
    .findByStudent_IdAndSubject_SubjectId(student.getId(), subject.getSubjectId())
    .ifPresent(existing -> grade.setGradeId(existing.getGradeId()));
// ↑ Tìm grade cũ theo (studentId, subjectId) — UNIQUE constraint
// Nếu có → setGradeId → JPA merge() → UPDATE
// Nếu không → gradeId = null → JPA persist() → INSERT

gradeRepository.save(grade);
```

| Tiêu chí | Đánh giá |
|----------|----------|
| **Độ phức tạp** | O(N) — N = số học sinh, mỗi HS 2 query (find + save) |
| **Tổng query** | 2N + 3 (validate teacher + classroom + class check + N×find + N×save) |
| **Transaction** | ✅ `@Transactional` — atomic, rollback nếu 1 HS lỗi |
| **Idempotent** | ✅ Gọi nhiều lần cho cùng kết quả (UPSERT) |
| **Tối ưu** | ⭐⭐⭐ (3/5) — Có thể batch `saveAll()` thay vì `save()` từng cái |

> [!WARNING]
> **Vấn đề tiềm ẩn:** Mỗi grade gọi 2 query (find + save) → lớp 40 HS = 80 queries. Có thể tối ưu bằng `saveAll()` hoặc `@Query` INSERT ON DUPLICATE KEY UPDATE.

### Cải thiện đề xuất

```java
// Hiện tại: N vòng lặp × 2 queries = 2N queries
for (Grade gradeInput : grades) {
    gradeRepository.findByStudent_IdAndSubject_SubjectId(...); // Query 1
    gradeRepository.save(grade);                                // Query 2
}

// Tối ưu: Batch find + batch save → 2 queries
Map<Long, Grade> existingMap = gradeRepository
    .findByStudent_IdInAndSubject_SubjectId(studentIds, subjectId)
    .stream().collect(Collectors.toMap(g -> g.getStudent().getId(), g -> g));

for (Grade input : grades) {
    Grade existing = existingMap.get(input.getStudent().getId());
    if (existing != null) input.setGradeId(existing.getGradeId());
}
gradeRepository.saveAll(grades); // Batch insert/update
```

---

## 5. Tính điểm trung bình có trọng số

**Vị trí:** [UserMapper.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/mapper/UserMapper.java#L42-L50)

### Công thức

```
ĐTB = Điểm_Miệng × 0.1 + Điểm_15p × 0.1 + Điểm_GK × 0.3 + Điểm_CK × 0.5
```

| Đầu điểm | Trọng số | Ý nghĩa |
|-----------|----------|---------|
| Miệng (oralScore) | 10% | Kiểm tra thường xuyên 1 |
| 15 phút (quiz15Score) | 10% | Kiểm tra thường xuyên 2 |
| Giữa kỳ (midtermScore) | 30% | Kiểm tra giữa kỳ |
| Cuối kỳ (finalScore) | 50% | Kiểm tra cuối kỳ |

### Implement

```java
default Double calcAverage(Grade g) {
    Double oral = g.getOralScore();
    Double q15  = g.getQuiz15Score();
    Double mid  = g.getMidtermScore();
    Double fin  = g.getFinalScore();
    
    // Null check: chỉ tính khi đủ 4 đầu điểm
    if (oral == null || q15 == null || mid == null || fin == null) return null;
    
    // Tính trọng số
    double avg = oral * 0.1 + q15 * 0.1 + mid * 0.3 + fin * 0.5;
    
    // Làm tròn 2 chữ số thập phân
    return Math.round(avg * 100.0) / 100.0;
}
```

| Tiêu chí | Đánh giá |
|----------|----------|
| **Độ phức tạp** | O(1) — phép tính số học đơn giản |
| **Độ chính xác** | Làm tròn 2 chữ số (ví dụ: 7.45) |
| **Xử lý null** | ✅ Trả về null nếu thiếu bất kỳ đầu điểm |
| **Vị trí tính** | Mapper layer (tính khi map Entity → Response) |
| **Tối ưu** | ⭐⭐⭐⭐⭐ (5/5) — đơn giản, chính xác, phù hợp |

### Xếp loại học lực (Frontend)

**Vị trí:** [constants.js](file:///d:/DACN/Student_service/frontend/src/constants.js#L44-L62)

```javascript
export const CLASSIFICATIONS = {
  EXCELLENT: { label: 'Giỏi',       min: 8.0, color: '#10B981' },
  GOOD:      { label: 'Khá',        min: 6.5, color: '#3B82F6' },
  AVERAGE:   { label: 'Trung bình', min: 5.0, color: '#F59E0B' },
  WEAK:      { label: 'Yếu',        min: 0,   color: '#EF4444' },
};

export function classifyGrade(avg) {
  if (avg >= 8.0) return 'Giỏi';
  if (avg >= 6.5) return 'Khá';
  if (avg >= 5.0) return 'Trung bình';
  return 'Yếu';
}
// Độ phức tạp: O(1) — tối đa 3 phép so sánh
```

---

## 6. Loại trùng lớp học bằng LinkedHashMap

**Vị trí:** [TeacherService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/teacher/TeacherService.java#L97-L119)

### Bài toán

Giáo viên có thể liên quan đến 1 lớp qua **3 nguồn khác nhau**:
1. Là GVCN (homeroom teacher)
2. Được phân công GVBM (class-subject-teacher)
3. Có lịch dạy (schedule)

→ Cùng 1 lớp có thể xuất hiện ở cả 3 nguồn → cần **loại trùng** + **giữ thứ tự ưu tiên**.

### Thuật toán

```java
Map<Long, Classroom> classMap = new LinkedHashMap<>();
// ↑ LinkedHashMap: giữ thứ tự chèn + O(1) lookup

// Nguồn 1: Lớp chủ nhiệm (ưu tiên cao nhất → put trước)
if (teacher.getClassroom() != null) {
    classMap.put(teacher.getClassroom().getClassId(), teacher.getClassroom());
}

// Nguồn 2: Lớp dạy qua phân công môn
if (teacher.getClassSubjects() != null) {
    for (ClassSubjectTeacher cs : teacher.getClassSubjects()) {
        classMap.putIfAbsent(cs.getClassroom().getClassId(), cs.getClassroom());
        // ↑ putIfAbsent: chỉ thêm nếu chưa có → không ghi đè lớp chủ nhiệm
    }
}

// Nguồn 3: Lớp dạy qua lịch
if (teacher.getSchedules() != null) {
    for (Schedule s : teacher.getSchedules()) {
        classMap.putIfAbsent(s.getClassroom().getClassId(), s.getClassroom());
    }
}

return new ArrayList<>(classMap.values());
```

### Phân tích

```
Giả sử GV có: 1 lớp CN, M lớp phân công, S lịch dạy

LinkedHashMap operations:
- put()        : O(1) — 1 lần
- putIfAbsent(): O(1) × (M + S) lần
- values()     : O(K) — K = số lớp duy nhất

Tổng: O(M + S + K) ≈ O(M + S)
```

| Tiêu chí | Đánh giá |
|----------|----------|
| **Độ phức tạp** | O(M + S) — M: phân công, S: lịch dạy |
| **Memory** | O(K) — K: số lớp duy nhất (thường < 10) |
| **Giữ thứ tự** | ✅ Lớp chủ nhiệm luôn đứng đầu |
| **Loại trùng** | ✅ `putIfAbsent()` — O(1) |
| **Tối ưu** | ⭐⭐⭐⭐ (4/5) — Tốt cho dữ liệu nhỏ, nếu nhiều GV thì nên batch query |

> [!TIP]
> **Tại sao chọn `LinkedHashMap`?**
> - `HashMap`: O(1) lookup nhưng **không đảm bảo thứ tự**
> - `TreeMap`: Sắp xếp theo key nhưng O(log N) lookup
> - `LinkedHashMap`: **O(1) lookup + giữ thứ tự chèn** → phù hợp nhất

---

## 7. Kiểm tra quyền dạy lớp — 3 nguồn

**Vị trí:** [TeacherService.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/services/teacher/TeacherService.java#L39-L57)

### Thuật toán

```
checkTeachingClass(teacher, classId):
   ↓
Check 1: teacher.classroom.classId == classId ?      ← O(1) property compare
  → YES → return (đủ quyền)
   ↓
Check 2: teacher.classSubjects.stream()
           .anyMatch(cs -> cs.classroom.classId == classId)  ← O(M) linear scan
  → FOUND → return
   ↓
Check 3: teacher.schedules.stream()
           .anyMatch(s -> s.classroom.classId == classId)    ← O(S) linear scan
  → FOUND → return
   ↓
throw NOT_TEACHING_CLASS                              ← Không có quyền
```

### Đánh giá

| Tiêu chí | Đánh giá |
|----------|----------|
| **Best case** | O(1) — GV là GVCN → check 1 thành công |
| **Average case** | O(M) — M phân công, thường < 5 |
| **Worst case** | O(M + S) — phải check cả 3 nguồn |
| **Short-circuit** | ✅ Dừng ngay khi tìm thấy quyền |
| **Tối ưu** | ⭐⭐⭐⭐ (4/5) — Tốt cho dữ liệu nhỏ |

---

## 8. Debounce Search (Frontend)

**Vị trí:** [useDebounce.js](file:///d:/DACN/Student_service/frontend/src/hooks/useDebounce.js)

### Nguyên lý

```mermaid
graph LR
    A["User gõ 'n'"] -->|"0ms"| B["Timer 1 set (300ms)"]
    C["User gõ 'ng'"] -->|"100ms"| D["Timer 1 clear ❌<br/>Timer 2 set (300ms)"]
    E["User gõ 'ngu'"] -->|"200ms"| F["Timer 2 clear ❌<br/>Timer 3 set (300ms)"]
    F -->|"500ms (sau 300ms idle)"| G["setDebounced('ngu') ← chỉ trigger 1 lần"]
```

### Implement

```javascript
export default function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);  // ← Cleanup: hủy timer cũ
  }, [value, delay]);

  return debounced;
}
```

| Tiêu chí | Đánh giá |
|----------|----------|
| **Giảm re-render** | ✅ Thay vì filter N lần/giây → chỉ filter khi ngừng gõ |
| **Delay** | 300ms — đủ nhanh cho UX, đủ chậm để gộp keystroke |
| **Memory** | O(1) — chỉ 1 timer + 1 state |
| **Tối ưu** | ⭐⭐⭐⭐⭐ (5/5) — Pattern chuẩn, tối ưu |

---

## 9. Token Refresh Queue (Frontend)

**Vị trí:** [api.js](file:///d:/DACN/Student_service/frontend/src/services/api.js#L20-L112)

### Bài toán

Khi access token hết hạn, **nhiều request đồng thời** có thể nhận 401. Nếu mỗi request đều gọi refresh → lãng phí + race condition.

### Thuật toán Queue

```mermaid
stateDiagram-v2
    [*] --> Idle: Init
    Idle --> Refreshing: Request nhận 401<br/>(isRefreshing = true)
    Refreshing --> Idle: Refresh thành công<br/>(processQueue + retry)
    Refreshing --> Logout: Refresh thất bại<br/>(processQueue error + redirect)
    
    Idle --> Idle: Request OK 200
    
    note right of Refreshing: Các request 401 khác<br/>→ push vào failedQueue<br/>→ chờ resolve/reject
```

```javascript
let isRefreshing = false;   // Semaphore
let failedQueue  = [];      // Promise queue

// Response interceptor:
if (error.response?.status === 401 && !originalRequest._retry) {
  
  if (isRefreshing) {
    // 📋 Xếp hàng — chờ request đang refresh xong
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    }).then(token => {
      // Khi refresh xong → retry với token mới
      originalRequest.headers.Authorization = `Bearer ${token}`;
      return api(originalRequest);
    });
  }
  
  isRefreshing = true;
  // ... gọi POST /refresh-token ...
  processQueue(null, newToken);   // ← Resolve tất cả request trong queue
  isRefreshing = false;
}
```

### Phân tích

| Tiêu chí | Đánh giá |
|----------|----------|
| **Pattern** | Mutual exclusion (semaphore) + Promise queue |
| **Concurrency** | ✅ Chỉ 1 request refresh, còn lại chờ |
| **Retry** | ✅ Tất cả request bị 401 đều auto-retry |
| **Failure** | ✅ Nếu refresh thất bại → redirect /login |
| **Memory** | O(K) — K = số request đồng thời bị 401 |
| **Tối ưu** | ⭐⭐⭐⭐⭐ (5/5) — Enterprise-grade pattern |

---

## 10. Client-side Filter & Pagination

**Vị trí:** [StudentManagement.jsx](file:///d:/DACN/Student_service/frontend/src/pages/admin/StudentManagement.jsx#L80-L85)

### Thuật toán

```javascript
// Bước 1: Filter — O(N)
const filtered = students.filter(s =>
  (s.fullName || s.username)?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
  s.studentCode?.toLowerCase().includes(debouncedSearch.toLowerCase())
);

// Bước 2: Paginate — O(1) (slice)
const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
```

### Đánh giá

| Tiêu chí | Đánh giá |
|----------|----------|
| **Loại** | Client-side (tải hết rồi lọc trên browser) |
| **Filter** | O(N) — linear scan + `String.includes()` |
| **Paginate** | O(1) — `Array.slice()` chỉ tạo view |
| **Case-insensitive** | ✅ `toLowerCase()` trước khi so sánh |
| **Multi-field** | ✅ Tìm theo fullName + studentCode |
| **Tối ưu** | ⭐⭐⭐ (3/5) — OK cho < 1000 records |

> [!WARNING]
> **Hạn chế:** Khi số lượng student > 1000, tải tất cả lên browser sẽ chậm. Nên chuyển sang **server-side pagination** với Spring Data `Pageable`.

### So sánh Client-side vs Server-side

| | Client-side (hiện tại) | Server-side (đề xuất) |
|-|------------------------|----------------------|
| Query API | 1 lần (tải tất cả) | Mỗi lần đổi trang/filter |
| Memory browser | O(N) tất cả records | O(pageSize) |
| Tốc độ filter | Instant (đã có data) | ~50-100ms (API call) |
| Phù hợp | < 500 records | > 500 records |

---

## 11. EntityGraph — Chống N+1 Query

**Vị trí:** [GradeRepository.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/repositories/GradeRepository.java), [ScheduleRepository.java](file:///d:/DACN/Student_service/src/main/java/com/example/student_service/repositories/ScheduleRepository.java)

### Bài toán N+1

```
❌ Không dùng EntityGraph:
SELECT * FROM grades WHERE student_id = 5;           -- 1 query → 8 grades
SELECT * FROM subjects WHERE subject_id = 1;          -- Query 2
SELECT * FROM subjects WHERE subject_id = 2;          -- Query 3
SELECT * FROM subjects WHERE subject_id = 3;          -- Query 4
... (8 queries cho subject)
SELECT * FROM teachers WHERE user_id = 1;             -- Query 10
... (8 queries cho teacher)
→ Tổng: 1 + 8 + 8 = 17 queries (N+1 problem)

✅ Với @EntityGraph:
SELECT g.*, s.*, t.* FROM grades g
  LEFT JOIN subjects s ON g.subject_id = s.subject_id
  LEFT JOIN teachers t ON g.teacher_id = t.user_id
  WHERE g.student_id = 5;
→ Tổng: 1 query duy nhất!
```

### Implement trong dự án

```java
// GradeRepository.java
@EntityGraph(attributePaths = {"subject", "teacher"})
List<Grade> findByStudent_Id(Long studentId);

@EntityGraph(attributePaths = {"student", "subject"})
List<Grade> findByTeacher_IdAndStudent_Classroom_ClassId(Long teacherId, Long classId);

@EntityGraph(attributePaths = {"student", "subject", "teacher"})
List<Grade> findByStudent_Classroom_ClassId(Long classId);

// ScheduleRepository.java
@EntityGraph(attributePaths = {"classroom", "teacher", "subject"})
List<Schedule> findByClassroom_ClassId(Long classId);
```

| Tiêu chí | Đánh giá |
|----------|----------|
| **Giảm queries** | 17 → 1 (cho 8 grades) |
| **Hiệu quả** | JOIN thay cho lazy load → giảm ~90% round-trips |
| **Memory** | Tăng nhẹ (tải eager) nhưng chấp nhận được |
| **Tối ưu** | ⭐⭐⭐⭐⭐ (5/5) — Best practice cho ORM |

### Nơi CHƯA dùng EntityGraph

Một số repository vẫn dùng **JPA derived queries đơn giản** (không EntityGraph):

```java
// StudentRepository — Không cần EntityGraph vì chỉ trả 1 record
Optional<Student> findByUser_UserId(Long userId);

// ClassroomRepository — findAll() chưa optimize
List<Classroom> findAll(); // ← Có thể N+1 khi access students/homeroomTeacher
```

---

## 12. Bảng tổng hợp đánh giá

| # | Thuật toán/Kỹ thuật | Big-O | Tối ưu | Ghi chú |
|---|---------------------|-------|--------|---------|
| 1 | BCrypt (strength=10) | O(2^10) | ⭐⭐⭐⭐ | An toàn, cố ý chậm |
| 2 | JWT HS512 Sign/Verify | O(1) | ⭐⭐⭐⭐⭐ | Cực nhanh, stateless |
| 3 | UPSERT điểm (per grade) | O(N) × 2 queries | ⭐⭐⭐ | Có thể batch optimize |
| 4 | Tính ĐTB trọng số | O(1) | ⭐⭐⭐⭐⭐ | Đơn giản, chính xác |
| 5 | Loại trùng LinkedHashMap | O(M+S) | ⭐⭐⭐⭐ | Tối ưu cho data nhỏ |
| 6 | Check quyền 3 nguồn | O(M+S) | ⭐⭐⭐⭐ | Short-circuit |
| 7 | Debounce (300ms) | O(1) | ⭐⭐⭐⭐⭐ | Pattern chuẩn |
| 8 | Token Refresh Queue | O(K) | ⭐⭐⭐⭐⭐ | Enterprise-grade |
| 9 | Client-side Filter | O(N) | ⭐⭐⭐ | OK < 500 records |
| 10 | EntityGraph JOIN FETCH | Giảm N+1 → 1 | ⭐⭐⭐⭐⭐ | Best practice |
| 11 | @Transactional(readOnly) | — | ⭐⭐⭐⭐ | Tối ưu Hibernate flush |
| 12 | Lazy Loading (React) | — | ⭐⭐⭐⭐ | Giảm bundle size |

### Đánh giá tổng thể: ⭐⭐⭐⭐ (4/5)

> Dự án sử dụng đúng các pattern và thuật toán phổ biến. Điểm mạnh nhất là hệ thống JWT + refresh token ở frontend, EntityGraph ở backend. Điểm có thể cải thiện là batch insert/update cho nhập điểm và server-side pagination.

---

## 13. Khuyến nghị cải thiện

### 13.1. Backend — Ưu tiên cao

| Vấn đề | Hiện tại | Đề xuất | Hiệu quả |
|--------|----------|---------|-----------|
| UPSERT N queries | `save()` trong vòng lặp (2N queries) | Batch `saveAll()` + map lookup (2 queries) | Giảm ~95% queries khi lớp 40 HS |
| Pagination | `findAll()` trả toàn bộ | `Pageable` + `Page<T>` | Giảm memory, tốc hơn với data lớn |
| findAll() N+1 | `classroomRepository.findAll()` | Thêm `@EntityGraph` cho `findAll()` | Giảm queries |

### 13.2. Backend — Ưu tiên vừa

| Vấn đề | Hiện tại | Đề xuất |
|--------|----------|---------|
| BCrypt cost | strength = 10 | Nâng lên 12 (4x chậm hơn, an toàn hơn) |
| Input validation | Chỉ `@Valid` cơ bản | Thêm `@Size`, `@Email`, `@Min`, `@Max` cho DTO |
| Logging | Chỉ log error | Thêm log cho business events (đăng nhập, nhập điểm) |

### 13.3. Frontend — Ưu tiên cao

| Vấn đề | Hiện tại | Đề xuất |
|--------|----------|---------|
| Data caching | Mỗi lần vào trang → gọi API mới | React Query / SWR → cache + revalidate |
| Bundle size | MUI full import | Tree-shaking hoặc `@mui/icons-material/xxx` |
| Error boundary | Chỉ `try/catch` trong component | React Error Boundary component |

### 13.4. Frontend — Ưu tiên vừa

| Vấn đề | Hiện tại | Đề xuất |
|--------|----------|---------|
| State management | Context + useState | Zustand/Redux nếu app phức tạp hơn |
| Form validation | Manual check | React Hook Form + Yup schema |
| Accessibility | Cơ bản | Thêm `aria-label`, keyboard navigation |
