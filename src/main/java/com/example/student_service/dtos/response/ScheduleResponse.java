package com.example.student_service.dtos.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ScheduleResponse {
    Long scheduleId;
    String dayOfWeek;
    Integer period;
    String subject;
    String teacherName;
    String classroomName;
    Long subjectId;
    Long teacherId;
    Long classId;
    String scheduleType;
    Long semesterId;
    String semesterName;
<<<<<<< HEAD
=======
    Long roomId;
    String roomName;
    String roomType;
    /** Cảnh báo về phòng (sai loại, vượt sức chứa, phòng ngưng) — không chặn lưu. */
    java.util.List<String> roomWarnings;
>>>>>>> code/unittest
}