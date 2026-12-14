# Các chức năng trong tài liệu nghiệp vụ mà hệ thống chưa có

Nguồn: 3 tài liệu `HỒ_SƠ_HỌC_SINH_THPT.docx`, `Ke_hoach_nghiep_vu_Quan_ly_thong_bao.docx`, `Ke_hoach_nghiep_vu_Quan_ly_phong_hoc_v3.docx`.

## 0. Hiện trạng hệ thống (đã đối chiếu với code)

| Đã có | Chưa có |
|---|---|
| Người dùng và 3 vai trò: Admin, Giáo viên, Học sinh | Phòng học, đăng ký phòng, đổi phòng |
| Lớp, môn, học kỳ, năm học, thời khóa biểu (không có phòng) | Đơn nghỉ phép |
| Điểm, hạnh kiểm | Hồ sơ học sinh mở rộng, khen thưởng, kỷ luật |
| Thông báo cơ bản: chuông, danh sách, đếm chưa đọc, đánh dấu đã đọc (bảng `notifications`: người nhận, tiêu đề, nội dung, loại, link, thời gian) | Soạn và gửi thông báo thủ công, lên lịch, thu hồi, nhắc nhở tự động, lịch sử thao tác |
| Học sinh chỉ có: mã HS, ngày sinh, giới tính, lớp | Hầu hết thông tin lý lịch, tuyển sinh, liên lạc, gia đình |

## 1. Quản lý phòng học

**Mục tiêu:** quản lý phòng thường, phòng thí nghiệm, phòng máy tính; không xếp trùng; đáp ứng nhu cầu ngoài thời khóa biểu.

1. **Danh mục phòng** (Admin): tên không trùng, loại (`NORMAL`, `LABORATORY`, `COMPUTER`), sức chứa, tòa nhà/tầng, mô tả, trạng thái `ACTIVE`/`INACTIVE`. Không xóa phòng có lịch sử, chỉ ngưng sử dụng. Khi ngưng phòng có lịch tương lai phải liệt kê các tiết bị ảnh hưởng.
2. **Phân phòng theo thời khóa biểu** (Admin): gán phòng cho từng tiết. Chặn trùng phòng, chặn phòng ngưng dùng. Cảnh báo hoặc chặn khi sai loại phòng hoặc vượt sức chứa (theo chính sách trường). Cho phép để trống (hiện "Chưa xếp phòng", chào cờ/sinh hoạt không cần phòng). Môn học cấu hình loại phòng yêu cầu.
3. **Giáo viên đăng ký phòng ngoài thời khóa biểu:** chọn phòng, ngày, khoảng tiết, số người, mục đích. Trạng thái `PENDING` → `APPROVED`/`REJECTED`/`CANCELLED`/`COMPLETED`. Admin duyệt; từ chối phải có lý do. Không trùng thời khóa biểu hoặc booking đã duyệt.
4. **Đổi phòng đã phân công:** Admin đổi trực tiếp (có lý do), hoặc giáo viên đề xuất cho tiết mình dạy rồi Admin duyệt. Khi còn `PENDING` thời khóa biểu chưa đổi. Không duyệt đề xuất lỗi thời (phòng cũ không còn khớp). Mọi lần đổi lưu lịch sử (`timetable_room_history`).
5. **Dịch vụ kiểm tra phòng khả dụng dùng chung:** đối chiếu thời khóa biểu và booking `APPROVED`; kiểm tra lại trong transaction/khóa khi duyệt để chống duyệt đồng thời.
6. **Phân quyền:** học sinh chỉ xem phòng trên thời khóa biểu; giáo viên xem danh sách phòng, lịch phòng và yêu cầu của mình; Admin toàn quyền.
7. **Bổ sung khác:** bảng danh mục tiết (`school_periods`), lịch phòng theo ngày/tuần, xử lý phòng hỏng/bảo trì.

## 2. Đơn nghỉ phép

| Người gửi | Người duyệt |
|---|---|
| Học sinh (nghỉ học) | Giáo viên chủ nhiệm của lớp đó |
| Giáo viên (nghỉ dạy/công tác) | Admin hoặc người được phân quyền |

- **Nội dung đơn:** khoảng thời gian (từ/đến ngày hoặc tiết/buổi), loại nghỉ (ốm, việc gia đình, việc cá nhân, khác), lý do, minh chứng đính kèm (tùy chọn), số điện thoại liên hệ.
- **Trạng thái:** `PENDING`, `APPROVED`, `REJECTED` (bắt buộc có lý do), `NEED_ADDITIONAL_INFO`, `CANCELLED` (rút đơn khi còn `PENDING`), `COMPLETED` (tự cập nhật khi hết thời gian nghỉ).
- **Quy tắc chính:** chỉ xem và tạo đơn của chính mình; ngày kết thúc không trước ngày bắt đầu; đơn đã duyệt hoặc từ chối không sửa trực tiếp (tạo đơn mới hoặc điều chỉnh có ghi nhận); lưu dấu vết mọi lần xử lý; đơn học sinh được duyệt không tự thay điểm danh; đơn giáo viên được duyệt không tự phân công dạy thay.
- **Giao diện:** học sinh có "Tạo đơn" và danh sách đơn; giáo viên có "Đơn nghỉ của tôi" và "Duyệt đơn học sinh" (chỉ giáo viên chủ nhiệm); Admin có danh sách, bộ lọc, thống kê, báo cáo.
- **Trường hợp đặc biệt:** nghỉ đột xuất (gửi sau, đánh dấu "gửi bổ sung"); nghỉ nhiều ngày hoặc nhiều khoảng rời rạc.

## 3. Hồ sơ học sinh THPT

Hiện tại chỉ có mã HS, ngày sinh, giới tính, lớp. Cần thêm:

1. **Lý lịch:** dân tộc, quốc tịch, tôn giáo, nơi sinh, quê quán, số CCCD (ngày và nơi cấp, không bắt buộc), địa chỉ thường trú, địa chỉ hiện tại, khối, ngày vào Đoàn, chức vụ trong lớp.
2. **Tuyển sinh:** năm tuyển sinh, khối nhập học, phương thức, nguyện vọng, điểm tuyển sinh (linh hoạt theo phương thức), điểm ưu tiên, trường THCS, năm tốt nghiệp THCS, ngày và trạng thái nhập học.
3. **Liên lạc:** số điện thoại, email trường, email cá nhân (cho phép để trống), người liên hệ khẩn cấp (họ tên, quan hệ, số điện thoại).
4. **Gia đình:** thông tin cha, mẹ, người giám hộ (có cờ "liên hệ chính"); hoàn cảnh gia đình (số thành viên, số anh chị em, mức hoàn cảnh, diện chính sách, ghi chú). Phần hoàn cảnh phải **giới hạn quyền xem**.
5. **Khen thưởng** (nhiều bản ghi theo năm học): tên, hình thức, lĩnh vực, cấp, năm học, ngày, đơn vị cấp, minh chứng, ghi chú.
6. **Kỷ luật:** nội dung và ngày vi phạm, lĩnh vực, hình thức xử lý, cấp xử lý, người lập biên bản, người ra quyết định, ngày quyết định, minh chứng.
   - Chỉ lưu trường hợp đã xác minh.
   - Học sinh không được sửa hoặc xóa.
   - Chỉ Admin và giáo viên có trách nhiệm được xem.
   - Mọi chỉnh sửa có lịch sử.
   - Không tự động xếp loại học lực hoặc hạnh kiểm theo số lần vi phạm.

## 4. Mở rộng quản lý thông báo

Đã có thông báo cơ bản theo từng người dùng. Còn thiếu:

1. **Soạn và gửi thủ công:** tiêu đề, nội dung, loại, mức ưu tiên (Bình thường/Quan trọng/Khẩn cấp), tệp đính kèm, thời hạn hiển thị.
   - Admin gửi toàn trường, theo khối, lớp hoặc cá nhân.
   - Giáo viên chỉ gửi cho lớp chủ nhiệm hoặc lớp/môn được phân công.
   - Học sinh không được tạo thông báo.
2. **Gửi ngay hoặc lên lịch;** Admin sửa được thông báo đã lên lịch nhưng chưa gửi.
3. **Thu hồi thông báo** (không xóa lịch sử gửi và đọc). Thông báo đã gửi không được âm thầm đổi nội dung.
4. **Hai nhóm trạng thái độc lập:**
   - Thông báo gốc: `DRAFT`, `SCHEDULED`, `SENT`, `RECALLED`, `EXPIRED`.
   - Người nhận: `UNREAD`, `READ`, `ARCHIVED`.
   - Cần bảng thông báo gốc tách riêng với bảng nhận theo người (hiện chỉ có một bảng).
5. **Thông báo tự động theo sự kiện:**
   - Thời khóa biểu: công bố, đổi tiết, đổi giáo viên, hủy hoặc thêm tiết.
   - Phòng học: phân phòng, đổi phòng, duyệt hoặc từ chối đăng ký, ngưng phòng.
   - Đơn nghỉ phép: gửi, duyệt, từ chối, cần bổ sung.
   - Hồ sơ: cần bổ sung, được xác nhận, khen thưởng mới, kỷ luật mới.
   - Nội dung nhạy cảm (hoàn cảnh gia đình, kỷ luật) không ghi chi tiết trong thông báo, chỉ dẫn đến màn hình chi tiết theo quyền.
6. **Nhắc nhở theo lịch (scheduler):** lịch kiểm tra, họp phụ huynh, hạn nộp bài, hoạt động trường, hạn nhập điểm, cập nhật hồ sơ. Thời điểm nhắc cấu hình được; không gửi trùng; ngừng nhắc khi sự kiện đổi, hủy hoặc đã kết thúc.
7. **Quản lý và theo dõi:**
   - Tìm kiếm và lọc theo tiêu đề, loại, thời gian, người tạo, trạng thái, mức ưu tiên.
   - Xem số người nhận, đã đọc, chưa đọc.
   - Lưu lịch sử thao tác tạo, sửa, gửi, lên lịch, thu hồi.
8. **Phía người nhận:** lọc theo loại và trạng thái đọc, tìm kiếm, lưu trữ hoặc ẩn khỏi danh sách cá nhân, trang chi tiết có tệp đính kèm, điều hướng đến màn hình liên quan.
9. **Phạm vi bản đầu:** chỉ thông báo trong website, chưa cần SMS, Zalo hoặc email.

## 5. Thứ tự triển khai đề xuất

Các phân hệ phụ thuộc lẫn nhau:

1. **Quản lý phòng học** (danh mục → phân phòng → đăng ký → đổi phòng).
2. **Đơn nghỉ phép.**
3. **Hồ sơ học sinh** (lý lịch, tuyển sinh, liên lạc, gia đình, khen thưởng, kỷ luật).
4. **Mở rộng thông báo:** làm sau cùng vì tích hợp sự kiện từ ba phân hệ trên.
   - Phần soạn/gửi thủ công và trạng thái đọc có thể làm sớm, độc lập.

## 6. Điểm tài liệu còn để mở (cần quyết định trước khi làm)

- Sai loại phòng, vượt sức chứa: chặn hay chỉ cảnh báo.
- Người duyệt đơn nghỉ của giáo viên: chỉ Admin, hay cấu hình thêm Ban giám hiệu hoặc tổ trưởng.
- Điểm danh và dạy thay: hiện chưa có trong hệ thống, tài liệu chỉ cung cấp thông tin tham khảo.
- Tệp đính kèm (minh chứng, thông báo): cần chốt loại tệp, dung lượng và nơi lưu (thư mục `uploads` hiện có).
- Lịch sử thao tác (audit): chốt cơ chế chung dùng cho phòng, đơn nghỉ, kỷ luật, thông báo.
- Tài liệu phòng học đánh số mục nhảy từ VII sang IX rồi XIII. Mục VIII, XI, XII không có, cần xác nhận có thiếu nội dung không.
