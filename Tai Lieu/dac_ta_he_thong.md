# ĐẶC TẢ VÀ MÔ TẢ HỆ THỐNG QUẢN LÝ HỌC TẬP (QLHT)

## 1. Giới thiệu chung (Overview)
- **Tên hệ thống:** Hệ thống Quản Lý Học Tập (Learning Management System - LMS)
- **Mục tiêu:** Tự động hóa các hoạt động quản lý, vận hành của nhà trường, thay thế cho việc quản lý sổ sách thủ công.
- **Nền tảng:** Web-based Application.
- **Mô hình kiến trúc:** Client - Server (Frontend giao tiếp với Backend qua RESTful API).

## 2. Các tác nhân và Quyền hạn (Roles)
Hệ thống phục vụ 3 nhóm đối tượng người dùng chính, mỗi nhóm có một không gian làm việc (workspace) biệt lập:
1. **Quản trị viên (Admin):** 
   - Quản lý toàn diện hệ thống: Quản lý nhân sự (Giáo viên, Học sinh), quản lý lớp học, môn học.
   - Phân công giảng dạy, sắp xếp và theo dõi thời khóa biểu toàn trường.
2. **Giáo viên (Teacher):**
   - Quản lý danh sách lớp học được phân công giảng dạy hoặc làm chủ nhiệm.
   - Xem thời khóa biểu và lịch dạy cá nhân.
   - Nhập điểm (hỗ trợ tính năng nhập điểm hàng loạt - Batch Mode) và theo dõi thống kê học lực học sinh.
3. **Học sinh (Student):**
   - Tra cứu điểm số cá nhân chi tiết.
   - Theo dõi thời khóa biểu.
   - Cập nhật và xem hồ sơ thông tin cá nhân.

## 3. Kiến trúc Công nghệ (Technology Stack)
- **Frontend (Giao diện người dùng):** 
  - **Framework:** ReactJS (Single Page Application - SPA) kết hợp công cụ build Vite.
  - **UI Library:** Material UI (MUI).
  - **Thư viện khác:** Axios (gọi API), React Router (điều hướng ảo), Recharts (hiển thị biểu đồ thống kê).
- **Backend (Máy chủ xử lý dữ liệu):**
  - **Ngôn ngữ & Framework:** Java 22, Spring Boot 3.4.x.
  - **ORM:** Spring Data JPA & Hibernate (Bảo vệ khỏi SQL Injection và ánh xạ Entity - Table).
  - **Bảo mật:** Spring Security kết hợp JSON Web Token (JWT) theo cơ chế Access Token / Refresh Token.
  - **Công cụ hỗ trợ:** MapStruct, Lombok (Tự động hóa mapping Entity sang DTO).
- **Cơ sở dữ liệu:** MySQL 8.0.

## 4. Đặc tả Yêu cầu Chức năng (Functional Requirements)

### 4.1. Module Xác thực và Phân quyền
- Đăng nhập vào hệ thống bằng tài khoản được cấp.
- Phân quyền động, từ chối truy cập trái phép.
- Cơ chế Refresh Token gia hạn phiên làm việc mượt mà mà không cần người dùng thao tác.

### 4.2. Module Quản lý Người dùng
- **Admin:** Thêm mới, cập nhật, xóa, tìm kiếm hồ sơ Giáo viên và Học sinh; Reset mật khẩu.
- **Teacher/Student:** Cập nhật thông tin cá nhân cơ bản.

### 4.3. Module Quản lý Đào tạo
- Quản lý danh mục cốt lõi: Khối lớp, Lớp học, Năm học, Học kỳ, Môn học.
- Quản lý và phân công giáo viên giảng dạy từng bộ môn của từng lớp.
- Thiết lập, xuất và hiển thị thời khóa biểu cho toàn trường, từng lớp hoặc cá nhân.

### 4.4. Module Quản lý Điểm số
- Nhập các loại đầu điểm theo cấu trúc: Điểm Miệng, 15 phút, 1 tiết, Điểm Thi.
- Cung cấp giao diện lưới nhập điểm hàng loạt (Batch Input) giúp giáo viên thao tác nhanh.
- Hệ thống tự động tính toán Điểm trung bình môn, Trung bình học kỳ.
- Trực quan hóa dữ liệu thống kê bằng biểu đồ.

## 5. Đặc tả Yêu cầu Phi chức năng (Non-Functional Requirements)
- **Bảo mật & An toàn dữ liệu:** Dữ liệu mật khẩu lưu trữ trong CSDL phải được mã hóa (BCrypt). Mọi endpoint API nghiệp vụ phải yêu cầu JWT Token hợp lệ.
- **Hiệu năng:** Hệ thống API phản hồi nhanh gọn, giao diện SPA hoạt động mượt mà, không giật lag khi chuyển trang.
- **Trải nghiệm người dùng (UX):** Thiết kế thân thiện, dễ sử dụng cho giáo viên và học sinh, hỗ trợ Dark/Light mode, cảnh báo thao tác rõ ràng.

---

## 6. Lịch sử Cập nhật (Version History & Changelog)

| Phiên bản | Ngày phát hành | Mô tả Cập nhật (Changelog) | Ghi chú |
|:---:|:---:|---|---|
| **v1.0.0** | Tuần 1 | **Khởi tạo dự án & Nền tảng (Initial Release):**<br/>- Cấu hình kiến trúc backend Spring Boot 3.4.x.<br/>- Khởi tạo frontend ReactJS + Vite.<br/>- Thiết kế ERD Cơ sở dữ liệu và ánh xạ thành các Entity.<br/>- Triển khai luồng Login/JWT Auth cơ bản. | Thiết lập khung hệ thống |
| **v1.1.0** | Tuần 2 | **Quản lý danh mục & Người dùng:**<br/>- Hoàn thiện module Quản lý Giáo viên, Học sinh.<br/>- Thiết kế các bảng dữ liệu bằng Material UI.<br/>- Thêm mới chức năng Quản lý Lớp học, Môn học, Năm học. | Cốt lõi Data |
| **v1.2.0** | Tuần 3 | **Nghiệp vụ Thời khóa biểu & Phân công:**<br/>- Cấu trúc chức năng Phân công chuyên môn.<br/>- Xếp thời khóa biểu và giao diện hiển thị lịch học/lịch dạy.<br/>- Tích hợp MapStruct & Lombok để chuẩn hóa DTO. | Luồng nghiệp vụ |
| **v1.3.0** | Tuần 4 | **Nghiệp vụ Điểm số & Nhập điểm hàng loạt:**<br/>- Ra mắt tính năng Batch Input cho giáo viên nhập điểm nhanh.<br/>- Tự động tính toán điểm trung bình.<br/>- Thiết kế Dashboard tích hợp Recharts cho giáo viên/admin. | Tính năng phức tạp |
| **v1.4.0** | Tuần 5<br/>*(Hiện tại)* | **Tối ưu hóa, UX/UI & Đóng gói:**<br/>- Hoàn thiện cơ chế Refresh Token cho phép duy trì đăng nhập (7 ngày).<br/>- Áp dụng Dark/Light Mode, tinh chỉnh UX/UI toàn hệ thống.<br/>- Viết tài liệu báo cáo, luồng dữ liệu (Data Flow) và Sơ đồ kiến trúc. | Phiên bản ổn định |
