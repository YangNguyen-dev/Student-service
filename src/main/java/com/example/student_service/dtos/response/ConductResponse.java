package com.example.student_service.dtos.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ConductResponse {
    Long conductId;
    Long studentId;
    String studentCode;
    String studentName;
    Long semesterId;
    String semesterName;
    String rating;
    String note;
}
