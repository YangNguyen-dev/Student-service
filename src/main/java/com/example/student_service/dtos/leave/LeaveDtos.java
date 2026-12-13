package com.example.student_service.dtos.leave;

import com.example.student_service.entities.LeaveRequest;
import com.example.student_service.entities.LeaveRequestRange;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** DTO của phân hệ đơn nghỉ phép. */
public final class LeaveDtos {

    private LeaveDtos() {
    }

    public record RangeDto(LocalDate fromDate, LocalDate toDate, LeaveRequestRange.Session session,
                           Integer periodFrom, Integer periodTo) {
    }

    /** Dữ liệu form gửi/sửa đơn (phần "data" của multipart). */
    public record LeaveForm(LeaveRequest.Type leaveType, String reason, String contactPhone, List<RangeDto> ranges,
                            Boolean removeAttachment) {
    }

    /** action: APPROVE / REJECT / REQUEST_INFO. note bắt buộc với REJECT và REQUEST_INFO. */
    public record ReviewForm(String action, String note) {
    }

    public record LeaveResponse(Long leaveId, Long requesterId, String requesterName, String requesterCode,
                                LeaveRequest.RequesterRole requesterRole, Long classId, String className,
                                LeaveRequest.Type leaveType, String reason, String contactPhone,
                                String attachmentName, LeaveRequest.Status status, String reviewerNote,
                                String reviewedByName, LocalDateTime reviewedAt, boolean retroactive,
                                LocalDate startDate, LocalDate endDate, Double totalDays, List<RangeDto> ranges,
                                String approverLabel, LocalDateTime createdAt, LocalDateTime updatedAt,
                                boolean canEdit, boolean canCancel, boolean canReview) {
    }

    public record LeaveStats(long total, Map<String, Long> byStatus, Map<String, Long> byType,
                             Map<String, Long> byRole, double approvedDays,
                             List<Map<String, Object>> topRequesters) {
    }
}
