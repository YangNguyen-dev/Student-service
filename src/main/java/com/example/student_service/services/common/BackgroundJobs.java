package com.example.student_service.services.common;

import com.example.student_service.services.announcement.AnnouncementService;
import com.example.student_service.services.announcement.ReminderService;
import com.example.student_service.services.leave.LeaveRequestService;
import com.example.student_service.services.room.RoomBookingService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Tác vụ nền chạy định kỳ: hoàn tất lượt mượn phòng / đơn nghỉ đã qua, gửi thông báo hẹn giờ, nhắc việc.
 * Mỗi tác vụ bọc try/catch riêng để lỗi một tác vụ không chặn các tác vụ khác.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BackgroundJobs {

    RoomBookingService roomBookingService;
    LeaveRequestService leaveRequestService;
    AnnouncementService announcementService;
    ReminderService reminderService;

    /** Mỗi phút: gửi thông báo hẹn giờ, chuyển hết hạn, gửi các mốc nhắc việc đến hạn. */
    @Scheduled(initialDelay = 20_000, fixedDelay = 60_000)
    public void everyMinute() {
        run("send scheduled announcements", announcementService::processDue);
        run("send reminders", reminderService::processDue);
    }

    /** Mỗi giờ: lượt mượn phòng đã qua ngày, đơn nghỉ đã hết kỳ nghỉ → COMPLETED. */
    @Scheduled(initialDelay = 30_000, fixedDelay = 3_600_000)
    public void hourly() {
        run("complete room bookings", roomBookingService::completePast);
        run("complete leave requests", leaveRequestService::completeEnded);
    }

    static void run(String name, Runnable task) {
        try {
            task.run();
        } catch (RuntimeException e) {
            log.warn("Background job '{}' failed: {}", name, e.getMessage(), e);
        }
    }
}
