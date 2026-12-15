package com.example.student_service.dtos.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SubjectResponse {
    Long subjectId;
    String subjectName;
    /** Loại phòng môn học cần (NORMAL/LABORATORY/COMPUTER), null = không yêu cầu. */
    com.example.student_service.entities.Room.Type requiredRoomType;
}
