package com.example.student_service.dtos.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SemesterRequest {
    String name;            // VD: "Học kỳ 1"
    Long academicYearId;
    String startDate;       // VD: "2025-09-01"
    String endDate;         // VD: "2026-01-15"
<<<<<<< HEAD
=======
    String gradeLockDate;   // VD: "2026-06-30" — null = không khóa
>>>>>>> code/unittest
}
