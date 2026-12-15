package com.example.student_service.dtos.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SemesterResponse {
    Long id;
    String name;
    Long academicYearId;
    String academicYearName;
    String startDate;
    String endDate;
    Boolean isCurrent;
<<<<<<< HEAD
=======
    String gradeLockDate;
    Boolean isGradeLocked;
>>>>>>> code/unittest
}
