package com.example.student_service.dtos.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AcademicYearRequest {
    String name;       // VD: "2025-2026"
    String startDate;  // VD: "2025-09-01"
    String endDate;    // VD: "2026-06-30"
}
