package com.example.student_service.dtos.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AcademicYearResponse {
    Long id;
    String name;
    String startDate;
    String endDate;
    List<SemesterResponse> semesters;
}
