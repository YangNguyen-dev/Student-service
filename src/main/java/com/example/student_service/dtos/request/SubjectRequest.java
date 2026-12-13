package com.example.student_service.dtos.request;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SubjectRequest {
    String subjectName;
    String description;
    /** Loại phòng môn học cần (NORMAL/LABORATORY/COMPUTER), null = không yêu cầu. */
    com.example.student_service.entities.Room.Type requiredRoomType;
}
