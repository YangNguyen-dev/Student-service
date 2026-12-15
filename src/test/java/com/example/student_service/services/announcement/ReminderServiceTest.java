package com.example.student_service.services.announcement;

import com.example.student_service.dtos.announcement.AnnouncementDtos.ReminderForm;
import com.example.student_service.entities.Announcement;
import com.example.student_service.entities.ReminderDelivery;
import com.example.student_service.entities.ReminderEvent;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.AnnouncementRepository;
import com.example.student_service.repositories.ReminderDeliveryRepository;
import com.example.student_service.repositories.ReminderEventRepository;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReminderServiceTest {

    @Mock ReminderEventRepository eventRepository;
    @Mock ReminderDeliveryRepository deliveryRepository;
    @Mock AnnouncementRepository announcementRepository;
    @Mock AnnouncementService announcementService;
    @Mock AudienceService audienceService;
    @Mock AccessService accessService;
    @Mock AuditService auditService;

    @InjectMocks ReminderService service;

    @Test
    void processDueSendsOnlyOffsetsThatAreDue() {
        LocalDateTime now = LocalDateTime.now();
        // nhắc 60' trước → đã đến hạn; nhắc 15' trước → chưa đến
        ReminderEvent e = event(now.plusMinutes(30), "60,15", now.minusHours(2));
        when(eventRepository.findByStatusAndEventTimeAfter(eq(ReminderEvent.Status.ACTIVE), any())).thenReturn(List.of(e));
        when(deliveryRepository.existsByEventIdAndVersionAndOffsetMinutes(7L, 1, 60)).thenReturn(false);
        when(announcementRepository.save(any(Announcement.class))).thenAnswer(inv -> inv.getArgument(0));
        when(announcementService.deliver(any())).thenReturn(35);

        int sent = service.processDue();

        assertEquals(1, sent);
        ArgumentCaptor<ReminderDelivery> delivery = ArgumentCaptor.forClass(ReminderDelivery.class);
        verify(deliveryRepository).save(delivery.capture());
        assertEquals(60, delivery.getValue().getOffsetMinutes());
        assertEquals(1, delivery.getValue().getVersion());
        assertEquals(35, delivery.getValue().getRecipientCount());
        ArgumentCaptor<Announcement> ann = ArgumentCaptor.forClass(Announcement.class);
        verify(announcementService).deliver(ann.capture());
        assertEquals(7L, ann.getValue().getReminderEventId());
        assertEquals("REMINDER", ann.getValue().getType());
    }

    @Test
    void processDueNeverSendsTheSameOffsetTwice() {
        LocalDateTime now = LocalDateTime.now();
        ReminderEvent e = event(now.plusMinutes(30), "60", now.minusHours(2));
        when(eventRepository.findByStatusAndEventTimeAfter(eq(ReminderEvent.Status.ACTIVE), any())).thenReturn(List.of(e));
        when(deliveryRepository.existsByEventIdAndVersionAndOffsetMinutes(7L, 1, 60)).thenReturn(true);

        assertEquals(0, service.processDue());

        verifyNoInteractions(announcementService);
        verify(deliveryRepository, never()).save(any());
    }

    @Test
    void processDueSkipsOffsetsThatPassedBeforeTheEventWasSaved() {
        LocalDateTime now = LocalDateTime.now();
        // sự kiện vừa sửa 10' trước; mốc 60' trước sự kiện đã trôi qua từ trước lúc lưu → không gửi bù
        ReminderEvent e = event(now.plusMinutes(30), "60", now.minusMinutes(10));
        when(eventRepository.findByStatusAndEventTimeAfter(eq(ReminderEvent.Status.ACTIVE), any())).thenReturn(List.of(e));

        assertEquals(0, service.processDue());

        verifyNoInteractions(announcementService);
        verify(deliveryRepository, never()).existsByEventIdAndVersionAndOffsetMinutes(any(), any(), any());
    }

    @Test
    void reminderMustBeInTheFuture() {
        ApiException ex = assertThrows(ApiException.class, () -> service.apply(1L, new ReminderEvent(),
                form(LocalDateTime.now().minusMinutes(1), List.of(60))));

        assertEquals(ErrorCode.SCHEDULE_TIME_INVALID, ex.getErrorCode());
        verifyNoInteractions(audienceService);
    }

    @Test
    void reminderAllowsAtMostSixOffsets() {
        ApiException ex = assertThrows(ApiException.class, () -> service.apply(1L, new ReminderEvent(),
                form(LocalDateTime.now().plusDays(10), List.of(0, 15, 60, 180, 1440, 4320, 10080))));

        assertEquals(ErrorCode.INVALID_REQUEST, ex.getErrorCode());
    }

    @Test
    void parseOffsetsIgnoresGarbage() {
        assertEquals(List.of(60, 15), ReminderService.parseOffsets("60, x ,15"));
        assertTrue(ReminderService.parseOffsets(null).isEmpty());
    }

    static ReminderEvent event(LocalDateTime eventTime, String offsets, LocalDateTime savedAt) {
        return ReminderEvent.builder().eventId(7L).title("Thi giữa kỳ Toán").category(ReminderEvent.Category.EXAM)
                .eventTime(eventTime).offsets(offsets).version(1).versionSavedAt(savedAt)
                .status(ReminderEvent.Status.ACTIVE).audienceScope(Announcement.Scope.CLASS).audienceValue("1")
                .audienceLabel("Lớp 10A1").build();
    }

    static ReminderForm form(LocalDateTime eventTime, List<Integer> offsets) {
        return new ReminderForm("Thi giữa kỳ", null, ReminderEvent.Category.EXAM, eventTime, offsets,
                Announcement.Scope.CLASS, List.of("1"), null);
    }
}
