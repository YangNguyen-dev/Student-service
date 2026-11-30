# BÁO CÁO UNIT TEST – HỆ THỐNG QUẢN LÝ HỌC TẬP (QLHT)

## 1. Thông tin nhóm

| STT | Họ và tên | MSSV | Vai trò trong phần Unit Test |
|:---:|-----------|------|------------------------------|
| 1 | *(điền tên)* | *(điền MSSV)* | Nhóm trưởng – phân tích chức năng, thiết kế test case |
| 2 | *(điền tên)* | *(điền MSSV)* | Viết test luồng thành công (TC01 – TC07) |
| 3 | *(điền tên)* | *(điền MSSV)* | Viết test luồng lỗi (TC08 – TC16) |
| 4 | *(điền tên)* | *(điền MSSV)* | Chạy test, tổng hợp báo cáo, viết hướng dẫn |

- **Môn học:** *(điền tên môn)* – **Lớp:** *(điền)* – **GVHD:** *(điền)*
- **Đề tài:** Hệ thống Quản lý Học tập (Spring Boot 3 + React)

---

## 2. Chức năng được kiểm thử

**Giáo viên nhập / cập nhật điểm hàng loạt cho một lớp theo học kỳ**

| Mục | Nội dung |
|-----|----------|
| Lớp | `com.example.student_service.services.teacher.TeacherService` |
| Phương thức | `void inputGrades(Long userId, Long classId, Long semesterId, List<Grade> grades)` |
| API tương ứng | `POST /teacher/grades` (khai báo trong `TeacherController`) |
| Mã nguồn | `src/main/java/com/example/student_service/services/teacher/TeacherService.java` |

**Quy tắc nghiệp vụ của chức năng:**
1. Giáo viên phải tồn tại.
2. Lớp phải tồn tại và giáo viên phải có quyền với lớp (là GVCN **hoặc** được phân công môn **hoặc** có lịch dạy lớp đó).
3. Nếu có `semesterId` → học kỳ đó phải tồn tại; nếu không có → dùng học kỳ đang kích hoạt (nếu không có kỳ nào kích hoạt → lỗi).
4. Mỗi học sinh trong danh sách phải tồn tại và thuộc đúng lớp.
5. Nếu học sinh đã có điểm môn đó trong học kỳ đó → **cập nhật** bản ghi cũ; ngược lại → **tạo mới**.

---

## 3. Công cụ sử dụng

| Công cụ | Phiên bản | Mục đích |
|---------|-----------|----------|
| **JUnit 5 (Jupiter)** | 5.11 (theo Spring Boot 3.4.3) | Framework viết và chạy unit test |
| **Mockito** | 5.x | Giả lập (mock) các Repository → test độc lập, không cần CSDL |
| **AssertJ** | 3.x | Viết assertion dễ đọc |
| **Gradle Wrapper** | có sẵn trong dự án (`gradlew.bat`) | Build và chạy test |

Tất cả nằm sẵn trong dependency `spring-boot-starter-test` của `build.gradle` → **không cần cài thêm thư viện**.

---

## 4. Test script

📄 `src/test/java/com/example/student_service/services/teacher/TeacherServiceInputGradesTest.java`

Kỹ thuật: **Phân hoạch tương đương** + **bao phủ mọi nhánh rẽ/ngoại lệ** trong phương thức. Mọi Repository được mock bằng `@Mock`, đối tượng cần test được tạo bằng `@InjectMocks`, dùng `ArgumentCaptor` để kiểm tra dữ liệu thực sự được truyền vào `gradeRepository.save(...)`.

### Bảng test case

| Mã | Tình huống | Đầu vào chính | Kết quả mong đợi |
|----|------------|---------------|------------------|
| TC01 | Nhập điểm mới cho 2 HS | 2 HS hợp lệ, chưa có điểm | `save()` 2 lần, đúng điểm/GV/môn/kỳ, `gradeId = null` |
| TC02 | HS đã có điểm | Repository trả về điểm cũ id=555 | Bản ghi được lưu giữ `gradeId = 555` (cập nhật) |
| TC03 | Nhập thiếu cột điểm | Chỉ có điểm miệng | Các cột còn lại lưu `null`, không lỗi |
| TC04 | Không truyền học kỳ | `semesterId = null` | Dùng học kỳ hiện tại, không gọi `findById` |
| TC05 | GV chủ nhiệm | GV không được phân công môn nhưng là GVCN | Cho phép nhập |
| TC06 | GV có lịch dạy | GV chỉ có lịch dạy lớp | Cho phép nhập |
| TC07 | Danh sách rỗng | `[]` | Không gọi `save()` |
| TC08 | GV không tồn tại | userId sai | `ApiException(TEACHER_NOT_FOUND)` |
| TC09 | Lớp không tồn tại | classId sai | `ApiException(CLASSROOM_NOT_FOUND)` |
| TC10 | GV không dạy lớp | Lớp 10A2 | `ApiException(NOT_TEACHING_CLASS)` |
| TC11 | Học kỳ không tồn tại | `semesterId = 999` | `ApiException(SEMESTER_NOT_FOUND)` |
| TC12 | Chưa kích hoạt học kỳ | `semesterId = null`, không có kỳ hiện tại | `ApiException(NO_CURRENT_SEMESTER)` |
| TC13 | HS không tồn tại | studentId = 9999 | `ApiException(STUDENT_NOT_FOUND)` |
| TC14 | HS thuộc lớp khác | HS lớp 10A2 | `ApiException(STUDENT_NOT_IN_CLASS)` |
| TC15 | HS chưa xếp lớp | `classroom = null` | `ApiException(STUDENT_NOT_IN_CLASS)` |
| TC16 | Lỗi ở giữa danh sách | HS1 hợp lệ, HS2 sai lớp, HS3 hợp lệ | Dừng tại HS2, chỉ `save()` 1 lần, HS3 không được xử lý |

Với mọi test case lỗi, script còn kiểm tra **`gradeRepository.save()` không bao giờ được gọi** → đảm bảo dữ liệu sai không bị ghi.

---

## 5. Thủ tục chạy script

### 5.1. Yêu cầu môi trường
- **JDK 22** (dự án khai báo toolchain Java 22). Kiểm tra: `java -version`
- Có kết nối Internet ở **lần chạy đầu tiên** (Gradle tải dependency); các lần sau chạy offline được.
- **KHÔNG cần** MySQL, **KHÔNG cần** chạy backend/frontend (vì đã mock toàn bộ Repository).

### 5.2. Cách 1 – Chạy bằng file script (Windows, nhanh nhất)
Nhấp đúp file **`run_unit_test.bat`** ở thư mục gốc dự án. Script sẽ chạy test và tự mở báo cáo HTML.

### 5.3. Cách 2 – Chạy bằng dòng lệnh
Mở terminal tại thư mục gốc dự án (`Student_service/`):

```bash
# Windows
gradlew.bat test --tests "com.example.student_service.services.teacher.TeacherServiceInputGradesTest"

# macOS / Linux
./gradlew test --tests "com.example.student_service.services.teacher.TeacherServiceInputGradesTest"
```

> [!NOTE]
> Nên dùng tham số `--tests` để chỉ chạy bộ unit test này. Nếu chạy `gradlew test` toàn bộ, test có sẵn `StudentServiceApplicationTests` sẽ cố khởi động Spring context và kết nối MySQL – sẽ lỗi nếu máy không có CSDL.

### 5.4. Cách 3 – Chạy trong IDE
- **IntelliJ IDEA:** mở file `TeacherServiceInputGradesTest.java` → bấm nút ▶ xanh cạnh tên lớp → *Run*.
- **VS Code:** cài *Extension Pack for Java* → mở file → bấm *Run Test* phía trên tên lớp, hoặc dùng tab **Testing**.

### 5.5. Xem kết quả
- Console in `BUILD SUCCESSFUL` khi tất cả test pass.
- Báo cáo HTML chi tiết: `build/reports/tests/test/index.html`
- Kết quả XML (dùng cho CI): `build/test-results/test/`

---

## 6. Kết quả thực thi

| Nhóm | Số test | Pass | Fail | Thời gian |
|------|:------:|:----:|:----:|:---------:|
| Luồng thành công | 7 | 7 | 0 | ~0.07 s |
| Luồng lỗi | 9 | 9 | 0 | ~2.0 s |
| **Tổng** | **16** | **16** | **0** | **~2.1 s** |

**Nhận xét:** Phương thức `inputGrades` xử lý đúng toàn bộ quy tắc nghiệp vụ, mọi nhánh lỗi đều ném đúng `ErrorCode` và không ghi dữ liệu sai. TC16 cho thấy khi lỗi xảy ra giữa danh sách, các bản ghi trước đó đã được `save()` – trong ứng dụng thật, annotation `@Transactional` sẽ rollback toàn bộ, nên dữ liệu vẫn nhất quán (hành vi rollback thuộc phạm vi **integration test**, nằm ngoài phạm vi unit test này).
