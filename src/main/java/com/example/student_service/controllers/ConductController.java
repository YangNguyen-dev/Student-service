package com.example.student_service.controllers;

import com.example.student_service.api.ApiResponse;
import com.example.student_service.dtos.request.ConductRequest;
import com.example.student_service.dtos.response.ConductResponse;
import com.example.student_service.entities.Conduct;
import com.example.student_service.services.conduct.ConductServiceImp;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/conducts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ConductController {

    ConductServiceImp conductService;

    private Long getUserId(Authentication authentication) {
        return Long.parseLong(authentication.getName());
    }

    /** GVCN set hạnh kiểm cho HS trong lớp chủ nhiệm */
    @PostMapping("/teacher")
    public ConductResponse setConduct(Authentication auth, @RequestBody ConductRequest request) {
        return toResponse(conductService.setConduct(getUserId(auth), request));
    }

    /** GVCN liệt kê hạnh kiểm lớp chủ nhiệm theo kỳ */
    @GetMapping("/teacher/homeroom")
    public List<ConductResponse> listHomeroom(Authentication auth,
                                              @RequestParam(required = false) Long semesterId) {
        return conductService.listHomeroomConduct(getUserId(auth), semesterId).stream()
                .map(this::toResponse).toList();
    }

    /** HS xem hạnh kiểm của mình */
    @GetMapping("/student/me")
    public List<ConductResponse> listMine(Authentication auth,
                                          @RequestParam(required = false) Long semesterId) {
        return conductService.listMyConduct(getUserId(auth), semesterId).stream()
                .map(this::toResponse).toList();
    }

    private ConductResponse toResponse(Conduct c) {
        return ConductResponse.builder()
                .conductId(c.getConductId())
                .studentId(c.getStudent().getId())
                .studentCode(c.getStudent().getStudentCode())
                .studentName(c.getStudent().getUser().getFullName() != null
                        ? c.getStudent().getUser().getFullName()
                        : c.getStudent().getUser().getUsername())
                .semesterId(c.getSemester().getId())
                .semesterName(c.getSemester().getName() + " - " + c.getSemester().getAcademicYear().getName())
                .rating(c.getRating())
                .note(c.getNote())
                .build();
    }
}
