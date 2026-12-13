package com.example.student_service.services.common;

import com.example.student_service.repositories.*;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Xóa / gỡ liên kết dữ liệu của các phân hệ mới trước khi AdminService xóa user, tiết TKB, lớp, năm học.
 * Bảng do Hibernate tạo không có ON DELETE CASCADE nên phải dọn thủ công.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional
public class DataCleanupService {

    RoomBookingRepository bookingRepository;
    RoomChangeRequestRepository changeRequestRepository;
    LeaveRequestRepository leaveRequestRepository;
    StudentProfileRepository profileRepository;
    StudentGuardianRepository guardianRepository;
    StudentRewardRepository rewardRepository;
    StudentDisciplineRepository disciplineRepository;
    AnnouncementRepository announcementRepository;
    ReminderEventRepository reminderEventRepository;

    public void beforeDeleteUser(Long userId) {
        bookingRepository.deleteAllForTeacher(userId);
        changeRequestRepository.deleteAllForTeacher(userId);
        bookingRepository.clearReviewer(userId);
        changeRequestRepository.clearReviewer(userId);
        leaveRequestRepository.deleteAll(leaveRequestRepository.findAllOfUser(userId));
        leaveRequestRepository.clearReviewer(userId);
        // Hồ sơ HS (student_id = user_id)
        guardianRepository.deleteAllForStudent(userId);
        rewardRepository.deleteAllForStudent(userId);
        disciplineRepository.deleteAllForStudent(userId);
        profileRepository.findById(userId).ifPresent(profileRepository::delete);
        profileRepository.clearVerifier(userId);
        // Thông báo/nhắc việc do người này tạo vẫn giữ lại cho người nhận
        announcementRepository.clearCreator(userId);
        reminderEventRepository.clearCreator(userId);
    }

    public void beforeDeleteSchedule(Long scheduleId) {
        changeRequestRepository.deleteAllForSchedule(scheduleId);
    }

    public void beforeDeleteClassroom(Long classId) {
        leaveRequestRepository.clearClassroom(classId);
    }

    public void beforeDeleteAcademicYear(Long academicYearId) {
        rewardRepository.clearAcademicYear(academicYearId);
        disciplineRepository.clearAcademicYear(academicYearId);
    }
}
