package com.example.student_service.services.room;

import com.example.student_service.dtos.room.RoomDtos.CalendarEntry;
import com.example.student_service.dtos.room.RoomDtos.RoomCalendar;
import com.example.student_service.dtos.room.RoomDtos.RoomResponse;
import com.example.student_service.entities.*;
import com.example.student_service.enums.Day;
import com.example.student_service.exception.ApiException;
import com.example.student_service.exception.ErrorCode;
import com.example.student_service.repositories.*;
import com.example.student_service.services.common.AccessService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Dịch vụ kiểm tra phòng trống dùng chung cho xếp phòng TKB, mượn phòng và đổi phòng.
 * Một phòng bị coi là bận ở một tiết khi: có tiết TKB (cùng học kỳ, cùng thứ, cùng tiết) đang dùng phòng,
 * hoặc có lượt mượn phòng đã được DUYỆT trùng ngày và giao khoảng tiết.
 * Khi duyệt/xếp phòng, các service gọi lại các hàm này sau khi đã khóa dòng phòng (SELECT ... FOR UPDATE).
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Transactional(readOnly = true)
public class RoomAvailabilityService {

    static final DateTimeFormatter DMY = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    static final List<RoomBooking.Status> APPROVED = List.of(RoomBooking.Status.APPROVED);
    static final List<RoomBooking.Status> CALENDAR_STATUSES =
            List.of(RoomBooking.Status.PENDING, RoomBooking.Status.APPROVED, RoomBooking.Status.COMPLETED);
    static final int MAX_CALENDAR_DAYS = 62;

    RoomRepository roomRepository;
    ScheduleRepository scheduleRepository;
    RoomBookingRepository bookingRepository;
    SemesterRepository semesterRepository;

    // ===== Tiện ích =====

    /** Thứ trong TKB ứng với ngày (Chủ nhật không có TKB → null). */
    public static Day toDay(LocalDate date) {
        DayOfWeek w = date.getDayOfWeek();
        return w == DayOfWeek.SUNDAY ? null : Day.values()[w.getValue() - 1];
    }

    public static String dayLabel(Day day) {
        return day == null ? "" : "Thứ " + (day.ordinal() + 2);
    }

    public static String scheduleLabel(Schedule s) {
        StringBuilder sb = new StringBuilder();
        sb.append("Lớp ").append(s.getClassroom() != null ? s.getClassroom().getClassroomName() : "?");
        if (s.getSubject() != null) sb.append(" · ").append(s.getSubject().getSubjectname());
        else if ("HOMEROOM".equals(s.getScheduleType())) sb.append(" · Sinh hoạt lớp");
        else if ("CEREMONY".equals(s.getScheduleType())) sb.append(" · Chào cờ");
        sb.append(" · ").append(dayLabel(s.getDay())).append(" tiết ").append(s.getPeriod());
        if (s.getSemester() != null) {
            sb.append(" · ").append(s.getSemester().getName());
            if (s.getSemester().getAcademicYear() != null) sb.append(" ").append(s.getSemester().getAcademicYear().getName());
        }
        return sb.toString();
    }

    public static String periodRange(int from, int to) {
        return from == to ? "tiết " + from : "tiết " + from + "–" + to;
    }

    public static void validatePeriodRange(Integer from, Integer to) {
        if (from == null || to == null || from < SchoolPeriod.FIRST || to > SchoolPeriod.LAST || from > to) {
            throw new ApiException(ErrorCode.INVALID_PERIOD_RANGE);
        }
    }

    /**
     * Học kỳ áp dụng TKB cho ngày: học kỳ có khoảng ngày chứa ngày đó;
     * nếu không học kỳ nào chứa (chưa khai báo/chưa cập nhật ngày) thì dùng học kỳ đang đánh dấu hiện tại.
     */
    public Semester semesterForDate(LocalDate date) {
        List<Semester> all = semesterRepository.findAll();
        for (Semester s : all) {
            if (s.getStartDate() != null && s.getEndDate() != null
                    && !date.isBefore(s.getStartDate()) && !date.isAfter(s.getEndDate())) {
                return s;
            }
        }
        return all.stream().filter(s -> Boolean.TRUE.equals(s.getIsCurrent())).findFirst().orElse(null);
    }

    /** Học kỳ hiện tại và các học kỳ chưa kết thúc. */
    public List<Semester> currentAndFutureSemesters() {
        LocalDate today = LocalDate.now();
        return semesterRepository.findAll().stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsCurrent())
                        || (s.getEndDate() != null && !s.getEndDate().isBefore(today)))
                .toList();
    }

    public Room requireRoom(Long roomId) {
        if (roomId == null) throw new ApiException(ErrorCode.ROOM_NOT_FOUND);
        return roomRepository.findById(roomId).orElseThrow(() -> new ApiException(ErrorCode.ROOM_NOT_FOUND));
    }

    /** Khóa dòng phòng trong transaction hiện tại trước khi kiểm tra trùng lần cuối. */
    public Room lockRoom(Long roomId) {
        return roomRepository.findByIdForUpdate(roomId).orElseThrow(() -> new ApiException(ErrorCode.ROOM_NOT_FOUND));
    }

    // ===== Kiểm tra trùng =====

    /**
     * Xung đột khi đặt phòng cho một tiết TKB (cùng học kỳ, thứ, tiết).
     * Bỏ qua chính tiết đang sửa (excludeScheduleId).
     */
    public List<String> conflictsForScheduleSlot(Long roomId, Semester semester, Day day, Integer period,
                                                 Long excludeScheduleId) {
        List<String> conflicts = new ArrayList<>();
        if (roomId == null || semester == null || day == null || period == null) return conflicts;

        for (Schedule other : scheduleRepository.findByRoom_RoomIdAndSemester_IdAndDayAndPeriodBetween(
                roomId, semester.getId(), day, period, period)) {
            if (!other.getScheduleId().equals(excludeScheduleId)) {
                conflicts.add("Phòng đã được xếp cho " + scheduleLabel(other));
            }
        }

        Map<LocalDate, Long> semesterOfDate = new HashMap<>();
        for (RoomBooking b : bookingRepository.findByRoom_RoomIdAndBookingDateGreaterThanEqualAndStatusIn(roomId, LocalDate.now(), APPROVED)) {
            if (toDay(b.getBookingDate()) != day) continue;
            // cùng quy tắc với conflictsForBooking: lượt mượn chỉ đụng TKB của học kỳ áp dụng cho ngày mượn
            Long semId = semesterOfDate.computeIfAbsent(b.getBookingDate(), d -> {
                Semester s = semesterForDate(d);
                return s == null ? -1L : s.getId();
            });
            if (!semester.getId().equals(semId)) continue;
            if (period < b.getPeriodFrom() || period > b.getPeriodTo()) continue;
            conflicts.add("Phòng đã được duyệt cho " + teacherName(b.getTeacher()) + " mượn ngày "
                    + b.getBookingDate().format(DMY) + " (" + periodRange(b.getPeriodFrom(), b.getPeriodTo()) + ")");
        }
        return conflicts;
    }

    /** Xung đột khi mượn phòng một ngày, khoảng tiết. Bỏ qua chính lượt mượn đang duyệt (excludeBookingId). */
    public List<String> conflictsForBooking(Long roomId, LocalDate date, int periodFrom, int periodTo, Long excludeBookingId) {
        List<String> conflicts = new ArrayList<>();
        Day day = toDay(date);
        Semester semester = semesterForDate(date);
        if (day != null && semester != null) {
            for (Schedule s : scheduleRepository.findByRoom_RoomIdAndSemester_IdAndDayAndPeriodBetween(
                    roomId, semester.getId(), day, periodFrom, periodTo)) {
                conflicts.add("Trùng thời khóa biểu: " + scheduleLabel(s));
            }
        }
        for (RoomBooking b : bookingRepository.findByRoom_RoomIdAndBookingDateAndStatusIn(roomId, date, APPROVED)) {
            if (b.getBookingId().equals(excludeBookingId)) continue;
            if (b.getPeriodTo() < periodFrom || b.getPeriodFrom() > periodTo) continue;
            conflicts.add("Trùng lượt mượn đã duyệt của " + teacherName(b.getTeacher()) + " ("
                    + periodRange(b.getPeriodFrom(), b.getPeriodTo()) + ")");
        }
        return conflicts;
    }

    public void requireFreeForSchedule(Long roomId, Semester semester, Day day, Integer period, Long excludeScheduleId) {
        List<String> conflicts = conflictsForScheduleSlot(roomId, semester, day, period, excludeScheduleId);
        if (!conflicts.isEmpty()) throw new ApiException(ErrorCode.ROOM_CONFLICT, ErrorCode.ROOM_CONFLICT.getMessage() + ": " + conflicts.get(0));
    }

    public void requireFreeForBooking(Long roomId, LocalDate date, int from, int to, Long excludeBookingId) {
        List<String> conflicts = conflictsForBooking(roomId, date, from, to, excludeBookingId);
        if (!conflicts.isEmpty()) throw new ApiException(ErrorCode.ROOM_CONFLICT, ErrorCode.ROOM_CONFLICT.getMessage() + ": " + conflicts.get(0));
    }

    // ===== Tra cứu phòng trống =====

    /** Phòng đang hoạt động, đúng loại/sức chứa (nếu có), còn trống ngày + khoảng tiết. */
    public List<RoomResponse> availableForBooking(LocalDate date, Integer from, Integer to, Room.Type type, Integer minCapacity) {
        validatePeriodRange(from, to);
        return roomRepository.findByStatusOrderByNameAsc(Room.Status.ACTIVE).stream()
                .filter(r -> type == null || r.getType() == type)
                .filter(r -> minCapacity == null || r.getCapacity() == null || r.getCapacity() >= minCapacity)
                .filter(r -> conflictsForBooking(r.getRoomId(), date, from, to, null).isEmpty())
                .map(RoomResponse::of)
                .toList();
    }

    /** Phòng đang hoạt động còn trống cho một tiết TKB. */
    public List<RoomResponse> availableForSlot(Long semesterId, Day day, Integer period, Long excludeScheduleId) {
        Semester semester = semesterRepository.findById(semesterId)
                .orElseThrow(() -> new ApiException(ErrorCode.SEMESTER_NOT_FOUND));
        return roomRepository.findByStatusOrderByNameAsc(Room.Status.ACTIVE).stream()
                .filter(r -> conflictsForScheduleSlot(r.getRoomId(), semester, day, period, excludeScheduleId).isEmpty())
                .map(RoomResponse::of)
                .toList();
    }

    // ===== Lịch phòng =====

    public RoomCalendar calendar(Long roomId, LocalDate from, LocalDate to) {
        Room room = requireRoom(roomId);
        if (from == null) from = LocalDate.now().with(DayOfWeek.MONDAY);
        if (to == null) to = from.plusDays(6);
        if (to.isBefore(from)) throw new ApiException(ErrorCode.INVALID_DATE_RANGE);
        if (from.plusDays(MAX_CALENDAR_DAYS).isBefore(to)) to = from.plusDays(MAX_CALENDAR_DAYS);

        List<CalendarEntry> entries = new ArrayList<>();
        Map<Long, List<Schedule>> schedulesBySemester = new HashMap<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            Day day = toDay(d);
            Semester sem = day == null ? null : semesterForDate(d);
            if (sem == null) continue;
            List<Schedule> semSchedules = schedulesBySemester.computeIfAbsent(sem.getId(),
                    id -> scheduleRepository.findByRoom_RoomIdAndSemester_IdIn(roomId, List.of(id)));
            for (Schedule s : semSchedules) {
                if (s.getDay() != day) continue;
                entries.add(new CalendarEntry(d, dayLabel(day), s.getPeriod(), s.getPeriod(), "SCHEDULE",
                        s.getScheduleId(), scheduleLabel(s), teacherName(s.getTeacher()), null));
            }
        }
        for (RoomBooking b : bookingRepository.findByRoom_RoomIdAndBookingDateBetweenAndStatusIn(roomId, from, to, CALENDAR_STATUSES)) {
            entries.add(new CalendarEntry(b.getBookingDate(), dayLabel(toDay(b.getBookingDate())), b.getPeriodFrom(),
                    b.getPeriodTo(), "BOOKING", b.getBookingId(), b.getPurpose(), teacherName(b.getTeacher()),
                    b.getStatus().name()));
        }
        entries.sort(Comparator.comparing(CalendarEntry::date).thenComparing(CalendarEntry::periodFrom));
        return new RoomCalendar(RoomResponse.of(room), from, to, entries);
    }

    static String teacherName(Teacher t) {
        return t == null ? null : AccessService.displayName(t.getUser());
    }
}
