package com.example.student_service.entities;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalTime;

/** Danh mục tiết học trong ngày (tiết 1–10) kèm giờ bắt đầu/kết thúc. */
@Entity
@Table(name = "school_periods")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SchoolPeriod {

    public static final int FIRST = 1;
    public static final int LAST = 10;

    @Id
    @Column(name = "period_number")
    Integer periodNumber;

    @Column(name = "start_time", nullable = false)
    LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    LocalTime endTime;

    /** MORNING / AFTERNOON */
    @Column(name = "session", length = 20)
    String session;
}
