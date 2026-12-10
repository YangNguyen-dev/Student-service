package com.example.student_service.exception;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ApiException extends RuntimeException {
    ErrorCode errorCode;
    /** Thông điệp chi tiết thay cho message mặc định của ErrorCode (vd: kèm lý do từ chối). */
    String detail;

    public ApiException(ErrorCode errorCode) {
        this(errorCode, null);
    }

    public ApiException(ErrorCode errorCode, String detail) {
        super(detail != null ? detail : errorCode.getMessage());
        this.errorCode = errorCode;
        this.detail = detail;
    }
}
