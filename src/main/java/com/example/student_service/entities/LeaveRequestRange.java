package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDate;

/**
 * Một khoảng nghỉ trong đơn: từ ngày – đến ngày, cả ngày / buổi sáng / buổi chiều / theo tiết.
 * Nghỉ theo buổi hoặc theo tiết chỉ áp dụng khi khoảng gồm đúng một ngày.
 */
@Entity
@Table(name = "leave_request_ranges")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class LeaveRequestRange {

    public enum Session { FULL_DAY, MORNING, AFTERNOON, PERIODS }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "range_id")
    Long rangeId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "leave_id", nullable = false)
    LeaveRequest leaveRequest;

    @Column(name = "from_date", nullable = false)
    LocalDate fromDate;

    @Column(name = "to_date", nullable = false)
    LocalDate toDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "session", nullable = false, length = 20)
    @Builder.Default
    Session session = Session.FULL_DAY;

    @Column(name = "period_from")
    Integer periodFrom;

    @Column(name = "period_to")
    Integer periodTo;
}
