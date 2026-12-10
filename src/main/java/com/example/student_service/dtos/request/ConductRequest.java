package com.example.student_service.dtos.request;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ConductRequest {
    Long studentId;
    Long semesterId;
    /** TOT / KHA / TB / YEU */
    String rating;
    String note;
}
