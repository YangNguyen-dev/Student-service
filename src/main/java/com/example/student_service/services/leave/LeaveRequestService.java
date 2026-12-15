package com.example.student_service.services.leave;

import com.example.student_service.dtos.leave.LeaveDtos.*;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Roles;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.LeaveRequestRepository;
import com.example.student_service.repositories.UserRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.common.FileStorageService;
import com.example.student_service.services.notification.NotificationServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Đơn nghỉ phép.
 * - HS gửi → GVCN lớp duyệt (lớp chưa có GVCN thì Admin duyệt thay). GV gửi → Admin duyệt.
 * - Chỉ người gửi xem/sửa/hủy đơn của mình; sửa/hủy khi PENDING hoặc NEED_ADDITIONAL_INFO (sửa xong quay về PENDING).
 * - Đơn đã duyệt/từ chối không sửa được. Từ chối / yêu cầu bổ sung bắt buộc ghi chú.
 * - APPROVED tự chuyển COMPLETED khi hết kỳ nghỉ (scheduler).
 * - Duyệt đơn không thay đổi điểm danh và không phân công dạy thay.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class LeaveRequestService {

    public static final String FOLDER = "leave";
    static final int MAX_RETROACTIVE_DAYS = 30;
    static final int MAX_FUTURE_DAYS = 180;
    static final int MAX_RANGES = 10;
    static final Pattern PHONE = Pattern.compile("^[0-9+ ().-]{8,20}$");
    static final DateTimeFormatter DMY = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    static final List<LeaveRequest.Status> ACTIVE = List.of(
            LeaveRequest.Status.PENDING, LeaveRequest.Status.NEED_ADDITIONAL_INFO, LeaveRequest.Status.APPROVED);

    LeaveRequestRepository leaveRepository;
    UserRepository userRepository;
    AccessService accessService;
    AuditService auditService;
    FileStorageService fileStorage;
    NotificationServiceImp notificationService;

    // ===== Người gửi =====

    @Transactional
    public LeaveResponse create(Long userId, LeaveForm form, MultipartFile file) {
        User user = accessService.requireUser(userId);
        LeaveRequest.RequesterRole role = requesterRoleOf(user);
        Classroom classroom = null;
        if (role == LeaveRequest.RequesterRole.STUDENT) {
            Student student = accessService.findStudent(userId).orElseThrow(() -> new ApiException(ErrorCode.STUDENT_NOT_FOUND));
            if (student.getClassroom() == null) throw new ApiException(ErrorCode.STUDENT_NO_CLASS);
            classroom = student.getClassroom();
        }
        LeaveRequest leave = LeaveRequest.builder()
                .requester(user).requesterRole(role).classroom(classroom)
                .status(LeaveRequest.Status.PENDING).build();
        applyForm(leave, form, null);
        if (file != null && !file.isEmpty()) {
            FileStorageService.StoredFile stored = fileStorage.store(file, FOLDER);
            leave.setAttachmentName(stored.storedName());
            leave.setAttachmentOriginalName(stored.originalName());
        }
        leave = leaveRepository.save(leave);
        auditService.log(AuditLog.LEAVE_REQUEST, leave.getLeaveId(), "SUBMIT", summary(leave));
        notifyApprovers(leave, "Đơn nghỉ phép mới");
        return toResponse(leave, userId);
    }

    @Transactional
    public LeaveResponse update(Long userId, Long leaveId, LeaveForm form, MultipartFile file) {
        LeaveRequest leave = requireOwn(userId, leaveId);
        if (!leave.isEditable()) throw new ApiException(ErrorCode.INVALID_STATUS, "Đơn đã được xử lý, không thể sửa");
        boolean wasNeedInfo = leave.getStatus() == LeaveRequest.Status.NEED_ADDITIONAL_INFO;
        applyForm(leave, form, leaveId);
        if (file != null && !file.isEmpty()) {
            FileStorageService.StoredFile stored = fileStorage.store(file, FOLDER);
            fileStorage.delete(FOLDER, leave.getAttachmentName());
            leave.setAttachmentName(stored.storedName());
            leave.setAttachmentOriginalName(stored.originalName());
        } else if (form != null && Boolean.TRUE.equals(form.removeAttachment()) && leave.getAttachmentName() != null) {
            fileStorage.delete(FOLDER, leave.getAttachmentName());
            leave.setAttachmentName(null);
            leave.setAttachmentOriginalName(null);
        }
        leave.setStatus(LeaveRequest.Status.PENDING);
        leave = leaveRepository.save(leave);
        auditService.log(AuditLog.LEAVE_REQUEST, leaveId, wasNeedInfo ? "RESUBMIT" : "UPDATE", summary(leave));
        if (wasNeedInfo) notifyApprovers(leave, "Đơn nghỉ phép đã được bổ sung");
        return toResponse(leave, userId);
    }

    @Transactional
    public LeaveResponse cancel(Long userId, Long leaveId) {
        LeaveRequest leave = requireOwn(userId, leaveId);
        if (!leave.isEditable()) throw new ApiException(ErrorCode.INVALID_STATUS, "Chỉ rút được đơn đang chờ duyệt");
        leave.setStatus(LeaveRequest.Status.CANCELLED);
        leaveRepository.save(leave);
        auditService.log(AuditLog.LEAVE_REQUEST, leaveId, "CANCEL", "Người gửi rút đơn");
        return toResponse(leave, userId);
    }

    public List<LeaveResponse> mine(Long userId) {
        return leaveRepository.findByRequester_UserIdOrderByCreatedAtDesc(userId).stream()
                .map(l -> toResponse(l, userId)).toList();
    }

    public LeaveResponse get(Long userId, Long leaveId) {
        LeaveRequest leave = requireViewable(userId, leaveId);
        return toResponse(leave, userId);
    }

    public ResponseEntity<Resource> attachment(Long userId, Long leaveId) {
        LeaveRequest leave = requireViewable(userId, leaveId);
        if (leave.getAttachmentName() == null) throw new ApiException(ErrorCode.FILE_NOT_FOUND);
        return fileStorage.download(FOLDER, leave.getAttachmentName(), leave.getAttachmentOriginalName());
    }

    public List<AuditLog> history(Long userId, Long leaveId) {
        requireViewable(userId, leaveId);
        return auditService.history(AuditLog.LEAVE_REQUEST, leaveId);
    }

    // ===== Người duyệt =====

    /** Đơn người dùng có quyền duyệt: GVCN → đơn HS lớp mình; Admin → đơn GV + đơn HS của lớp chưa có GVCN. */
    public List<LeaveResponse> reviewQueue(Long userId, LeaveRequest.Status status) {
        List<LeaveRequest> list = new ArrayList<>();
        Optional<Teacher> teacher = accessService.findTeacher(userId);
        if (teacher.isPresent() && teacher.get().getClassroom() != null) {
            list.addAll(leaveRepository.findByRequesterRoleAndClassroom_ClassIdOrderByCreatedAtDesc(
                    LeaveRequest.RequesterRole.STUDENT, teacher.get().getClassroom().getClassId()));
        }
        if (accessService.isAdmin(userId)) {
            list.addAll(leaveRepository.findByRequesterRoleOrderByCreatedAtDesc(LeaveRequest.RequesterRole.TEACHER));
            leaveRepository.findByRequesterRoleOrderByCreatedAtDesc(LeaveRequest.RequesterRole.STUDENT).stream()
                    .filter(l -> l.getClassroom() == null || l.getClassroom().getHomeroomTeacher() == null)
                    .forEach(list::add);
        }
        return list.stream()
                .filter(l -> status == null || l.getStatus() == status)
                .filter(l -> l.getStatus() != LeaveRequest.Status.CANCELLED || status == LeaveRequest.Status.CANCELLED)
                .sorted(Comparator.comparing(LeaveRequest::getCreatedAt).reversed())
                .map(l -> toResponse(l, userId)).toList();
    }

    @Transactional
    public LeaveResponse review(Long userId, Long leaveId, ReviewForm form) {
        LeaveRequest leave = leaveRepository.findById(leaveId).orElseThrow(() -> new ApiException(ErrorCode.LEAVE_NOT_FOUND));
        User reviewer = accessService.requireUser(userId);
        if (!canReview(userId, leave)) throw new ApiException(ErrorCode.FORBIDDEN, "Bạn không có quyền duyệt đơn này");
        if (leave.getStatus() != LeaveRequest.Status.PENDING) throw new ApiException(ErrorCode.INVALID_STATUS, "Chỉ xử lý được đơn đang chờ duyệt");
        String action = form == null || form.action() == null ? "" : form.action().trim().toUpperCase(Locale.ROOT);
        String note = form == null || form.note() == null || form.note().isBlank() ? null : form.note().trim();

        LeaveRequest.Status next;
        String title;
        switch (action) {
            case "APPROVE" -> {
                next = LeaveRequest.Status.APPROVED;
                title = "Đơn nghỉ phép được duyệt";
            }
            case "REJECT" -> {
                if (note == null) throw new ApiException(ErrorCode.REASON_REQUIRED);
                next = LeaveRequest.Status.REJECTED;
                title = "Đơn nghỉ phép bị từ chối";
            }
            case "REQUEST_INFO" -> {
                if (note == null) throw new ApiException(ErrorCode.REASON_REQUIRED, "Nhập nội dung cần bổ sung");
                next = LeaveRequest.Status.NEED_ADDITIONAL_INFO;
                title = "Đơn nghỉ phép cần bổ sung thông tin";
            }
            default -> throw new ApiException(ErrorCode.INVALID_REQUEST, "Hành động không hợp lệ");
        }
        // Đơn đã duyệt mà kỳ nghỉ đã qua thì hoàn tất luôn
        if (next == LeaveRequest.Status.APPROVED && leave.getEndDate().isBefore(LocalDate.now())) {
            next = LeaveRequest.Status.COMPLETED;
        }
        leave.setStatus(next);
        leave.setReviewerNote(note == null ? null : truncate(note, 1000));
        leave.setReviewedBy(reviewer);
        leave.setReviewedAt(LocalDateTime.now());
        leaveRepository.save(leave);
        auditService.log(AuditLog.LEAVE_REQUEST, leaveId, action, note);
        notificationService.create(leave.getRequester(), title,
                periodText(leave) + (note == null ? "" : ". Ghi chú: " + truncate(note, 300)),
                "LEAVE", ownLink(leave));
        return toResponse(leave, userId);
    }

    // ===== Admin: danh sách, lọc, thống kê, báo cáo =====

    public List<LeaveResponse> adminSearch(Long adminId, LeaveRequest.RequesterRole role, LeaveRequest.Status status,
                                           LeaveRequest.Type type, Long classId, LocalDate from, LocalDate to, String q) {
        return filter(role, status, type, classId, from, to, q).stream().map(l -> toResponse(l, adminId)).toList();
    }

    public LeaveStats stats(LocalDate from, LocalDate to) {
        List<LeaveRequest> list = filter(null, null, null, null, from, to, null);
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (LeaveRequest.Status s : LeaveRequest.Status.values()) byStatus.put(s.name(), 0L);
        Map<String, Long> byType = new LinkedHashMap<>();
        for (LeaveRequest.Type t : LeaveRequest.Type.values()) byType.put(t.name(), 0L);
        Map<String, Long> byRole = new LinkedHashMap<>();
        for (LeaveRequest.RequesterRole r : LeaveRequest.RequesterRole.values()) byRole.put(r.name(), 0L);
        double approvedDays = 0;
        Map<Long, double[]> perUser = new HashMap<>();
        Map<Long, String> names = new HashMap<>();
        for (LeaveRequest l : list) {
            byStatus.merge(l.getStatus().name(), 1L, Long::sum);
            byType.merge(l.getLeaveType().name(), 1L, Long::sum);
            byRole.merge(l.getRequesterRole().name(), 1L, Long::sum);
            if (l.getStatus() == LeaveRequest.Status.APPROVED || l.getStatus() == LeaveRequest.Status.COMPLETED) {
                double d = l.getTotalDays() == null ? 0 : l.getTotalDays();
                approvedDays += d;
                double[] acc = perUser.computeIfAbsent(l.getRequester().getUserId(), k -> new double[2]);
                acc[0] += 1;
                acc[1] += d;
                names.put(l.getRequester().getUserId(), AccessService.displayName(l.getRequester())
                        + (l.getClassroom() != null ? " (" + l.getClassroom().getClassroomName() + ")" : " (GV)"));
            }
        }
        List<Map<String, Object>> top = perUser.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue()[1], a.getValue()[1]))
                .limit(10)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("userId", e.getKey());
                    m.put("name", names.get(e.getKey()));
                    m.put("requests", (long) e.getValue()[0]);
                    m.put("days", e.getValue()[1]);
                    return m;
                }).toList();
        return new LeaveStats(list.size(), byStatus, byType, byRole, approvedDays, top);
    }

    /** Báo cáo CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt). */
    public byte[] exportCsv(LeaveRequest.RequesterRole role, LeaveRequest.Status status, LeaveRequest.Type type,
                            Long classId, LocalDate from, LocalDate to, String q) {
        StringBuilder sb = new StringBuilder("﻿");
        sb.append("Mã đơn,Người gửi,Vai trò,Lớp,Loại nghỉ,Thời gian nghỉ,Số ngày,Lý do,Trạng thái,Người duyệt,Ghi chú duyệt,Gửi bổ sung,Ngày gửi\n");
        for (LeaveRequest l : filter(role, status, type, classId, from, to, q)) {
            sb.append(l.getLeaveId()).append(',')
                    .append(csv(AccessService.displayName(l.getRequester()))).append(',')
                    .append(l.getRequesterRole() == LeaveRequest.RequesterRole.STUDENT ? "Học sinh" : "Giáo viên").append(',')
                    .append(csv(l.getClassroom() == null ? "" : l.getClassroom().getClassroomName())).append(',')
                    .append(csv(typeLabel(l.getLeaveType()))).append(',')
                    .append(csv(periodText(l))).append(',')
                    .append(l.getTotalDays() == null ? "" : l.getTotalDays()).append(',')
                    .append(csv(l.getReason())).append(',')
                    .append(csv(statusLabel(l.getStatus()))).append(',')
                    .append(csv(AccessService.displayName(l.getReviewedBy()))).append(',')
                    .append(csv(l.getReviewerNote())).append(',')
                    .append(Boolean.TRUE.equals(l.getRetroactive()) ? "Có" : "").append(',')
                    .append(l.getCreatedAt() == null ? "" : l.getCreatedAt().toLocalDate().format(DMY)).append('\n');
        }
        return sb.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    @Transactional
    public int completeEnded() {
        return leaveRepository.completeEnded(LocalDate.now());
    }

    // ===== Quyền =====

    /** Người duyệt đơn: GVCN lớp (đơn HS); Admin (đơn GV, hoặc đơn HS khi lớp chưa có GVCN). */
    public boolean canReview(Long userId, LeaveRequest leave) {
        if (userId == null || userId.equals(leave.getRequester().getUserId())) return false;
        if (leave.getRequesterRole() == LeaveRequest.RequesterRole.TEACHER) return accessService.isAdmin(userId);
        Classroom c = leave.getClassroom();
        if (c != null && c.getHomeroomTeacher() != null) return AccessService.isHomeroomTeacher(userId, c);
        return accessService.isAdmin(userId);
    }

    private LeaveRequest requireOwn(Long userId, Long leaveId) {
        LeaveRequest leave = leaveRepository.findById(leaveId).orElseThrow(() -> new ApiException(ErrorCode.LEAVE_NOT_FOUND));
        if (!leave.getRequester().getUserId().equals(userId)) throw new ApiException(ErrorCode.LEAVE_NOT_FOUND);
        return leave;
    }

    /** Xem đơn: người gửi, người có quyền duyệt, hoặc Admin. */
    private LeaveRequest requireViewable(Long userId, Long leaveId) {
        LeaveRequest leave = leaveRepository.findById(leaveId).orElseThrow(() -> new ApiException(ErrorCode.LEAVE_NOT_FOUND));
        boolean ok = leave.getRequester().getUserId().equals(userId) || canReview(userId, leave) || accessService.isAdmin(userId);
        if (!ok) throw new ApiException(ErrorCode.LEAVE_NOT_FOUND);
        return leave;
    }

    private LeaveRequest.RequesterRole requesterRoleOf(User user) {
        if (AccessService.hasRole(user, Roles.STUDENT)) return LeaveRequest.RequesterRole.STUDENT;
        if (AccessService.hasRole(user, Roles.TEACHER)) return LeaveRequest.RequesterRole.TEACHER;
        throw new ApiException(ErrorCode.FORBIDDEN, "Chỉ học sinh và giáo viên được gửi đơn nghỉ");
    }

    // ===== Kiểm tra dữ liệu đơn =====

    /** Kiểm tra form và ghi vào đơn; excludeId là đơn đang sửa (bỏ qua khi kiểm tra trùng với đơn khác). */
    void applyForm(LeaveRequest leave, LeaveForm form, Long excludeId) {
        if (form == null || form.leaveType() == null) throw new ApiException(ErrorCode.INVALID_REQUEST, "Chọn loại nghỉ");
        if (form.reason() == null || form.reason().isBlank()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Nhập lý do nghỉ");
        String phone = form.contactPhone() == null || form.contactPhone().isBlank() ? null : form.contactPhone().trim();
        if (phone != null && !PHONE.matcher(phone).matches()) throw new ApiException(ErrorCode.INVALID_REQUEST, "Số điện thoại liên hệ không hợp lệ");
        List<RangeDto> ranges = validateRanges(form.ranges());

        // Không trùng với đơn khác đang chờ/đã duyệt của chính mình
        if (leave.getRequester() != null) {
            for (LeaveRequest other : leaveRepository.findByRequester_UserIdAndStatusIn(leave.getRequester().getUserId(), ACTIVE)) {
                if (other.getLeaveId().equals(excludeId)) continue;
                for (LeaveRequestRange r : other.getRanges()) {
                    for (RangeDto d : ranges) {
                        if (overlaps(d.fromDate(), d.toDate(), d.session(), d.periodFrom(), d.periodTo(),
                                r.getFromDate(), r.getToDate(), r.getSession(), r.getPeriodFrom(), r.getPeriodTo())) {
                            throw new ApiException(ErrorCode.LEAVE_OVERLAPPING_RANGES,
                                    "Thời gian nghỉ trùng với đơn #" + other.getLeaveId() + " đã gửi");
                        }
                    }
                }
            }
        }

        leave.setLeaveType(form.leaveType());
        leave.setReason(truncate(form.reason().trim(), 1000));
        leave.setContactPhone(phone);
        leave.getRanges().clear();
        double days = 0;
        for (RangeDto d : ranges) {
            leave.getRanges().add(LeaveRequestRange.builder().leaveRequest(leave)
                    .fromDate(d.fromDate()).toDate(d.toDate()).session(d.session())
                    .periodFrom(d.periodFrom()).periodTo(d.periodTo()).build());
            days += d.session() == LeaveRequestRange.Session.FULL_DAY
                    ? ChronoUnit.DAYS.between(d.fromDate(), d.toDate()) + 1 : 0.5;
        }
        leave.setStartDate(ranges.get(0).fromDate());
        leave.setEndDate(ranges.stream().map(RangeDto::toDate).max(Comparator.naturalOrder()).orElseThrow());
        leave.setTotalDays(days);
        leave.setRetroactive(leave.getStartDate().isBefore(LocalDate.now()));
    }

    /** Chuẩn hóa + kiểm tra các khoảng nghỉ; trả về danh sách sắp theo ngày bắt đầu. */
    static List<RangeDto> validateRanges(List<RangeDto> input) {
        if (input == null || input.isEmpty()) throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Chọn thời gian nghỉ");
        if (input.size() > MAX_RANGES) throw new ApiException(ErrorCode.INVALID_REQUEST, "Tối đa " + MAX_RANGES + " khoảng nghỉ trong một đơn");
        LocalDate today = LocalDate.now();
        List<RangeDto> out = new ArrayList<>();
        for (RangeDto r : input) {
            if (r == null || r.fromDate() == null) throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Chọn ngày bắt đầu nghỉ");
            LocalDate to = r.toDate() == null ? r.fromDate() : r.toDate();
            if (to.isBefore(r.fromDate())) throw new ApiException(ErrorCode.INVALID_DATE_RANGE);
            if (r.fromDate().isBefore(today.minusDays(MAX_RETROACTIVE_DAYS))) {
                throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Chỉ gửi bổ sung đơn trong vòng " + MAX_RETROACTIVE_DAYS + " ngày");
            }
            if (to.isAfter(today.plusDays(MAX_FUTURE_DAYS))) {
                throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Chỉ xin nghỉ trước tối đa " + MAX_FUTURE_DAYS + " ngày");
            }
            LeaveRequestRange.Session session = r.session() == null ? LeaveRequestRange.Session.FULL_DAY : r.session();
            Integer pf = null, pt = null;
            if (session != LeaveRequestRange.Session.FULL_DAY && !to.equals(r.fromDate())) {
                throw new ApiException(ErrorCode.INVALID_DATE_RANGE, "Nghỉ theo buổi/tiết chỉ áp dụng cho một ngày");
            }
            if (session == LeaveRequestRange.Session.PERIODS) {
                pf = r.periodFrom();
                pt = r.periodTo() == null ? pf : r.periodTo();
                if (pf == null || pf < SchoolPeriod.FIRST || pt > SchoolPeriod.LAST || pf > pt) {
                    throw new ApiException(ErrorCode.INVALID_PERIOD_RANGE);
                }
            }
            out.add(new RangeDto(r.fromDate(), to, session, pf, pt));
        }
        out.sort(Comparator.comparing(RangeDto::fromDate));
        for (int i = 0; i < out.size(); i++) {
            for (int j = i + 1; j < out.size(); j++) {
                RangeDto a = out.get(i), b = out.get(j);
                if (overlaps(a.fromDate(), a.toDate(), a.session(), a.periodFrom(), a.periodTo(),
                        b.fromDate(), b.toDate(), b.session(), b.periodFrom(), b.periodTo())) {
                    throw new ApiException(ErrorCode.LEAVE_OVERLAPPING_RANGES);
                }
            }
        }
        return out;
    }

    /** Hai khoảng nghỉ có giao nhau không (cùng ngày nhưng khác buổi/khác tiết thì không giao). */
    static boolean overlaps(LocalDate aFrom, LocalDate aTo, LeaveRequestRange.Session aS, Integer aPf, Integer aPt,
                            LocalDate bFrom, LocalDate bTo, LeaveRequestRange.Session bS, Integer bPf, Integer bPt) {
        if (aTo.isBefore(bFrom) || bTo.isBefore(aFrom)) return false;
        if (aS == LeaveRequestRange.Session.FULL_DAY || bS == LeaveRequestRange.Session.FULL_DAY) return true;
        // cả hai là một ngày, cùng ngày
        int[] a = periodsOf(aS, aPf, aPt), b = periodsOf(bS, bPf, bPt);
        return a[0] <= b[1] && b[0] <= a[1];
    }

    private static int[] periodsOf(LeaveRequestRange.Session s, Integer pf, Integer pt) {
        return switch (s) {
            case MORNING -> new int[]{1, 5};
            case AFTERNOON -> new int[]{6, 10};
            case PERIODS -> new int[]{pf, pt};
            default -> new int[]{1, 10};
        };
    }

    // ===== Thông báo & hiển thị =====

    private void notifyApprovers(LeaveRequest leave, String title) {
        String who = AccessService.displayName(leave.getRequester());
        String msg = who + (leave.getClassroom() != null ? " (lớp " + leave.getClassroom().getClassroomName() + ")" : "")
                + " xin nghỉ " + periodText(leave) + (Boolean.TRUE.equals(leave.getRetroactive()) ? " [gửi bổ sung]" : "");
        Classroom c = leave.getClassroom();
        if (leave.getRequesterRole() == LeaveRequest.RequesterRole.STUDENT && c != null && c.getHomeroomTeacher() != null) {
            notificationService.create(c.getHomeroomTeacher().getUser(), title, msg, "LEAVE", "/teacher/leave?tab=review");
            return;
        }
        for (User admin : userRepository.findActiveByRole(Roles.ADMIN)) {
            notificationService.create(admin, title, msg, "LEAVE", "/admin/leave-requests");
        }
    }

    private static String ownLink(LeaveRequest l) {
        return l.getRequesterRole() == LeaveRequest.RequesterRole.STUDENT ? "/student/leave" : "/teacher/leave";
    }

    static String periodText(LeaveRequest l) {
        return l.getRanges().stream().map(r -> {
            String d = r.getFromDate().equals(r.getToDate()) ? r.getFromDate().format(DMY)
                    : r.getFromDate().format(DMY) + "–" + r.getToDate().format(DMY);
            return switch (r.getSession()) {
                case MORNING -> d + " (sáng)";
                case AFTERNOON -> d + " (chiều)";
                case PERIODS -> d + " (tiết " + r.getPeriodFrom() + (r.getPeriodTo().equals(r.getPeriodFrom()) ? "" : "–" + r.getPeriodTo()) + ")";
                default -> d;
            };
        }).collect(Collectors.joining("; "));
    }

    private String summary(LeaveRequest l) {
        return typeLabel(l.getLeaveType()) + ": " + periodText(l) + " — " + truncate(l.getReason(), 200);
    }

    public static String typeLabel(LeaveRequest.Type t) {
        return switch (t) {
            case SICK -> "Nghỉ ốm";
            case FAMILY -> "Việc gia đình";
            case PERSONAL -> "Việc cá nhân";
            case OTHER -> "Khác";
        };
    }

    public static String statusLabel(LeaveRequest.Status s) {
        return switch (s) {
            case PENDING -> "Chờ duyệt";
            case APPROVED -> "Đã duyệt";
            case REJECTED -> "Từ chối";
            case NEED_ADDITIONAL_INFO -> "Cần bổ sung";
            case CANCELLED -> "Đã rút";
            case COMPLETED -> "Hoàn tất";
        };
    }

    private List<LeaveRequest> filter(LeaveRequest.RequesterRole role, LeaveRequest.Status status, LeaveRequest.Type type,
                                      Long classId, LocalDate from, LocalDate to, String q) {
        String needle = q == null || q.isBlank() ? null : q.trim().toLowerCase(Locale.ROOT);
        return leaveRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(l -> role == null || l.getRequesterRole() == role)
                .filter(l -> status == null || l.getStatus() == status)
                .filter(l -> type == null || l.getLeaveType() == type)
                .filter(l -> classId == null || (l.getClassroom() != null && classId.equals(l.getClassroom().getClassId())))
                .filter(l -> from == null || !l.getEndDate().isBefore(from))
                .filter(l -> to == null || !l.getStartDate().isAfter(to))
                .filter(l -> needle == null
                        || String.valueOf(AccessService.displayName(l.getRequester())).toLowerCase(Locale.ROOT).contains(needle)
                        || l.getRequester().getUsername().toLowerCase(Locale.ROOT).contains(needle)
                        || l.getReason().toLowerCase(Locale.ROOT).contains(needle))
                .toList();
    }

    LeaveResponse toResponse(LeaveRequest l, Long viewerId) {
        boolean own = l.getRequester().getUserId().equals(viewerId);
        String code = l.getRequesterRole() == LeaveRequest.RequesterRole.STUDENT
                ? accessService.findStudent(l.getRequester().getUserId()).map(Student::getStudentCode).orElse(null)
                : accessService.findTeacher(l.getRequester().getUserId()).map(Teacher::getTeacherCode).orElse(null);
        Classroom c = l.getClassroom();
        String approver;
        if (l.getRequesterRole() == LeaveRequest.RequesterRole.TEACHER) approver = "Quản trị viên";
        else if (c != null && c.getHomeroomTeacher() != null) approver = "GVCN " + AccessService.displayName(c.getHomeroomTeacher().getUser());
        else approver = "Quản trị viên (lớp chưa có GVCN)";
        List<RangeDto> ranges = l.getRanges().stream()
                .map(r -> new RangeDto(r.getFromDate(), r.getToDate(), r.getSession(), r.getPeriodFrom(), r.getPeriodTo()))
                .toList();
        return new LeaveResponse(l.getLeaveId(), l.getRequester().getUserId(), AccessService.displayName(l.getRequester()), code,
                l.getRequesterRole(), c == null ? null : c.getClassId(), c == null ? null : c.getClassroomName(),
                l.getLeaveType(), l.getReason(), l.getContactPhone(), l.getAttachmentOriginalName(), l.getStatus(),
                l.getReviewerNote(), AccessService.displayName(l.getReviewedBy()), l.getReviewedAt(),
                Boolean.TRUE.equals(l.getRetroactive()), l.getStartDate(), l.getEndDate(), l.getTotalDays(), ranges,
                approver, l.getCreatedAt(), l.getUpdatedAt(),
                own && l.isEditable(), own && l.isEditable(),
                !own && l.getStatus() == LeaveRequest.Status.PENDING && canReview(viewerId, l));
    }

    private static String csv(String s) {
        if (s == null) return "";
        String v = s.replace("\r", " ").replace("\n", " ");
        if (!v.isEmpty() && "=+-@".indexOf(v.charAt(0)) >= 0) v = "'" + v; // chặn CSV injection khi mở bằng Excel
        return v.contains(",") || v.contains("\"") ? "\"" + v.replace("\"", "\"\"") + "\"" : v;
    }

    static String truncate(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }
}
