package com.example.student_service.services.room;

import com.example.student_service.entities.*;
import com.example.student_service.enums.Day;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.AccessService;
import com.example.student_service.services.common.AuditService;
import com.example.student_service.services.notification.NotificationServiceImp;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/** Kiểm tra trùng phòng (TKB ↔ lượt mượn) và cảnh báo khi xếp phòng cho tiết học. */
class RoomServicesTest {

    static final Semester HK1 = Semester.builder().id(1L).name("HK1")
            .startDate(LocalDate.now().minusMonths(1)).endDate(LocalDate.now().plusMonths(3)).isCurrent(true).build();

    @Nested
    @ExtendWith(MockitoExtension.class)
    class Availability {

        @Mock RoomRepository roomRepository;
        @Mock ScheduleRepository scheduleRepository;
        @Mock RoomBookingRepository bookingRepository;
        @Mock SemesterRepository semesterRepository;

        @InjectMocks RoomAvailabilityService availability;

        @Test
        void toDayMapsCalendarDaysAndSundayHasNoTimetable() {
            LocalDate monday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
            assertEquals(Day.MONDAY, RoomAvailabilityService.toDay(monday));
            assertEquals(Day.SATURDAY, RoomAvailabilityService.toDay(monday.plusDays(5)));
            assertNull(RoomAvailabilityService.toDay(monday.plusDays(6)));
        }

        @Test
        void slotIsBusyWhenAnotherScheduleUsesTheRoom() {
            Schedule other = schedule(9L, Day.MONDAY, 2);
            when(scheduleRepository.findByRoom_RoomIdAndSemester_IdAndDayAndPeriodBetween(5L, 1L, Day.MONDAY, 2, 2))
                    .thenReturn(List.of(other));

            List<String> conflicts = availability.conflictsForScheduleSlot(5L, HK1, Day.MONDAY, 2, null);

            assertEquals(1, conflicts.size());
            assertTrue(conflicts.get(0).contains("10A1"));
        }

        @Test
        void editingAScheduleIgnoresItself() {
            when(scheduleRepository.findByRoom_RoomIdAndSemester_IdAndDayAndPeriodBetween(5L, 1L, Day.MONDAY, 2, 2))
                    .thenReturn(List.of(schedule(9L, Day.MONDAY, 2)));

            assertTrue(availability.conflictsForScheduleSlot(5L, HK1, Day.MONDAY, 2, 9L).isEmpty());
        }

        @Test
        void approvedBookingBlocksTimetableSlotOnSameWeekday() {
            LocalDate nextMonday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
            RoomBooking booking = RoomBooking.builder().bookingId(3L).bookingDate(nextMonday).periodFrom(1).periodTo(3)
                    .status(RoomBooking.Status.APPROVED).build();
            when(bookingRepository.findByRoom_RoomIdAndBookingDateGreaterThanEqualAndStatusIn(eq(5L), any(), anyList()))
                    .thenReturn(List.of(booking));
            when(semesterRepository.findAll()).thenReturn(List.of(HK1));

            assertEquals(1, availability.conflictsForScheduleSlot(5L, HK1, Day.MONDAY, 2, null).size());
            assertTrue(availability.conflictsForScheduleSlot(5L, HK1, Day.MONDAY, 4, null).isEmpty());
        }

        @Test
        void bookingConflictsWithTimetableAndOverlappingApprovedBooking() {
            LocalDate nextMonday = LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY));
            when(semesterRepository.findAll()).thenReturn(List.of(HK1));
            when(scheduleRepository.findByRoom_RoomIdAndSemester_IdAndDayAndPeriodBetween(5L, 1L, Day.MONDAY, 3, 5))
                    .thenReturn(List.of(schedule(9L, Day.MONDAY, 4)));
            RoomBooking overlapping = RoomBooking.builder().bookingId(3L).bookingDate(nextMonday).periodFrom(5).periodTo(6).build();
            RoomBooking separate = RoomBooking.builder().bookingId(4L).bookingDate(nextMonday).periodFrom(7).periodTo(8).build();
            when(bookingRepository.findByRoom_RoomIdAndBookingDateAndStatusIn(eq(5L), eq(nextMonday), anyList()))
                    .thenReturn(List.of(overlapping, separate));

            List<String> conflicts = availability.conflictsForBooking(5L, nextMonday, 3, 5, null);

            assertEquals(2, conflicts.size());
            assertTrue(conflicts.get(0).startsWith("Trùng thời khóa biểu"));
        }

        @Test
        void semesterForDateFallsBackToCurrentSemester() {
            Semester old = Semester.builder().id(2L).startDate(LocalDate.now().minusYears(1))
                    .endDate(LocalDate.now().minusMonths(6)).isCurrent(false).build();
            Semester current = Semester.builder().id(3L).isCurrent(true).build();
            when(semesterRepository.findAll()).thenReturn(List.of(old, current));

            assertSame(current, availability.semesterForDate(LocalDate.now().plusYears(2)));
        }

        @Test
        void invalidPeriodRangeIsRejected() {
            ApiException ex = assertThrows(ApiException.class, () -> RoomAvailabilityService.validatePeriodRange(4, 2));
            assertEquals(ErrorCode.INVALID_PERIOD_RANGE, ex.getErrorCode());
        }
    }

    @Nested
    @ExtendWith(MockitoExtension.class)
    class ScheduleRoom {

        @Mock ScheduleRepository scheduleRepository;
        @Mock StudentRepository studentRepository;
        @Mock TimetableRoomHistoryRepository historyRepository;
        @Mock RoomAvailabilityService availability;
        @Mock AccessService accessService;
        @Mock AuditService auditService;
        @Mock NotificationServiceImp notificationService;

        @InjectMocks ScheduleRoomService scheduleRoomService;

        @Test
        void wrongRoomTypeAndOverCapacityOnlyWarn() {
            Room lab = Room.builder().roomId(5L).name("P.101").type(Room.Type.NORMAL).capacity(30).build();
            Schedule s = schedule(1L, Day.MONDAY, 1);
            s.getSubject().setRequiredRoomType(Room.Type.COMPUTER);
            s.setRoom(lab);
            when(studentRepository.countByClassroom_ClassId(1L)).thenReturn(40L);

            List<String> warnings = scheduleRoomService.warnings(s);

            assertEquals(2, warnings.size());
            assertTrue(warnings.get(0).contains("Phòng máy tính"));
            assertTrue(warnings.get(1).contains("40"));
        }

        @Test
        void inactiveRoomIsBlockedForNewAssignment() {
            Room broken = Room.builder().roomId(5L).name("P.102").status(Room.Status.INACTIVE).build();

            ApiException ex = assertThrows(ApiException.class,
                    () -> scheduleRoomService.validateRoomForSlot(schedule(1L, Day.MONDAY, 1), broken));

            assertEquals(ErrorCode.ROOM_INACTIVE, ex.getErrorCode());
            verifyNoInteractions(availability);
        }

        @Test
        void ceremonyDoesNotTakeARoom() {
            Schedule ceremony = schedule(1L, Day.MONDAY, 1);
            ceremony.setScheduleType("CEREMONY");

            ApiException ex = assertThrows(ApiException.class,
                    () -> scheduleRoomService.validateRoomForSlot(ceremony, Room.builder().roomId(5L).build()));

            assertEquals(ErrorCode.ROOM_NOT_REQUIRED, ex.getErrorCode());
        }

        @Test
        void validationLocksRoomThenChecksDoubleBooking() {
            Room room = Room.builder().roomId(5L).name("P.103").build();
            Schedule s = schedule(1L, Day.TUESDAY, 3);
            doThrow(new ApiException(ErrorCode.ROOM_CONFLICT)).when(availability)
                    .requireFreeForSchedule(5L, HK1, Day.TUESDAY, 3, 1L);

            ApiException ex = assertThrows(ApiException.class, () -> scheduleRoomService.validateRoomForSlot(s, room));

            assertEquals(ErrorCode.ROOM_CONFLICT, ex.getErrorCode());
            var order = inOrder(availability);
            order.verify(availability).lockRoom(5L);
            order.verify(availability).requireFreeForSchedule(5L, HK1, Day.TUESDAY, 3, 1L);
        }
    }

    static Schedule schedule(Long id, Day day, int period) {
        Schedule s = new Schedule();
        s.setScheduleId(id);
        s.setDay(day);
        s.setPeriod(period);
        s.setSemester(HK1);
        s.setClassroom(Classroom.builder().classId(1L).classroomName("10A1").build());
        Subject subject = new Subject();
        subject.setSubjectname("Tin học");
        s.setSubject(subject);
        return s;
    }
}
