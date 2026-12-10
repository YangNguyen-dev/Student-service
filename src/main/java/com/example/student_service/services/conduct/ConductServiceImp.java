package com.example.student_service.services.conduct;

import com.example.student_service.dtos.request.ConductRequest;
import com.example.student_service.entities.Conduct;

import java.util.List;

public interface ConductServiceImp {

    /** GVCN set/update hạnh kiểm cho 1 HS trong 1 kỳ (upsert). */
    Conduct setConduct(Long teacherUserId, ConductRequest request);

    /** GVCN liệt kê hạnh kiểm của lớp chủ nhiệm theo kỳ. */
    List<Conduct> listHomeroomConduct(Long teacherUserId, Long semesterId);

    /** HS xem hạnh kiểm của mình (tất cả kỳ, hoặc 1 kỳ). */
    List<Conduct> listMyConduct(Long studentUserId, Long semesterId);
}
