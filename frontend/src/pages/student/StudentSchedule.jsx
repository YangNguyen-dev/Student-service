import { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import { Box, Typography, CircularProgress, Alert, TextField, MenuItem } from '@mui/material';
import { EventAvailableRounded, MenuBookRounded, TodayRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Stat } from '../../components/ui';
import WeeklyTimetable, { NextLessonButton } from '../../components/WeeklyTimetable';
import useSchoolPeriods from '../../hooks/useSchoolPeriods';
import PageIcon from '@mui/icons-material/CalendarMonthOutlined';

const JS_DAY = [null, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

/** Thời khóa biểu của học sinh: số liệu nhanh + lưới tuần. */
export default function StudentSchedule() {
  const t = useTokens();
  const periods = useSchoolPeriods();
  const [schedule, setSchedule] = useState([]);
  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, c, sems] = await Promise.all([
          studentService.getSchedule(),
          studentService.getClassroom().catch(() => null),
          studentService.getSemesters(),
        ]);
        setSchedule(s || []); setClassroom(c); setSemesters(sems || []);
        const current = (sems || []).find((sem) => sem.isCurrent);
        if (current) setSelectedSemester(current.id);
      } catch { setError('Không thể tải dữ liệu'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    try { setSchedule(await studentService.getSchedule(semId || undefined)); }
    catch { setError('Không thể tải lịch học'); }
  };

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải lịch học...</Typography>
    </Box>
  );

  const currentSem = semesters.find((s) => String(s.id) === String(selectedSemester));
  const subtitle = [
    classroom?.classroomName && `Lớp ${classroom.classroomName}`,
    classroom?.homeroomTeacher && `GVCN: ${classroom.homeroomTeacher}`,
    currentSem && `${currentSem.name} — Năm học ${currentSem.academicYearName}`,
  ].filter(Boolean).join(' · ');
  const regular = schedule.filter((l) => !l.scheduleType);
  const todayCount = schedule.filter((l) => l.dayOfWeek === JS_DAY[new Date().getDay()]).length;

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Học sinh · Thời khóa biểu"
        title="Thời khóa biểu"
        subtitle={subtitle || 'Lịch học hàng tuần'}
        actions={semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)} sx={{ minWidth: 220 }}>
            {semesters.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Box sx={{ display: 'grid', gap: 2, mb: 2.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
        <Stat icon={<TodayRounded />} tone="primary" label="Hôm nay" value={`${todayCount} tiết`}
          note={todayCount ? 'Xem cột được tô sáng' : 'Không có tiết học'} />
        <Stat icon={<EventAvailableRounded />} tone="success" label="Số tiết / tuần" value={schedule.length}
          note={`${regular.length} tiết môn học`} />
        <Stat icon={<MenuBookRounded />} tone="accent" label="Số môn học" value={new Set(regular.map((l) => l.subject)).size} />
        <NextLessonButton lessons={schedule} periods={periods} />
      </Box>

      <WeeklyTimetable lessons={schedule} mode="student" periods={periods} />
    </Box>
  );
}
