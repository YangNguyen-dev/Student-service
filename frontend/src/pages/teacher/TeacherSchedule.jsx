import { useState, useEffect } from 'react';
import { teacherService } from '../../services/teacherService';
import { Box, Typography, CircularProgress, Alert, TextField, MenuItem } from '@mui/material';
import { EventAvailableRounded, GroupsRounded, TodayRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Stat } from '../../components/ui';
import WeeklyTimetable, { NextLessonButton } from '../../components/WeeklyTimetable';
import useSchoolPeriods from '../../hooks/useSchoolPeriods';
import PageIcon from '@mui/icons-material/CalendarMonthOutlined';

const JS_DAY = [null, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

/** Lịch dạy của giáo viên: số liệu nhanh + lưới tuần (cả buổi sáng và buổi chiều). */
export default function TeacherSchedule() {
  const t = useTokens();
  const periods = useSchoolPeriods();
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, sems] = await Promise.all([teacherService.getMySchedule(), teacherService.getSemesters()]);
        setSchedule(s || []); setSemesters(sems || []);
        const current = (sems || []).find((sem) => sem.isCurrent);
        if (current) setSelectedSemester(current.id);
      } catch { setError('Không thể tải lịch dạy'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    try { setSchedule(await teacherService.getMySchedule(semId || undefined)); }
    catch { setError('Không thể tải lịch dạy'); }
  };

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải lịch dạy...</Typography>
    </Box>
  );

  const currentSem = semesters.find((s) => s.id === selectedSemester);
  const todayCount = schedule.filter((l) => l.dayOfWeek === JS_DAY[new Date().getDay()]).length;
  const classes = [...new Set(schedule.map((l) => l.classroomName).filter(Boolean))].sort();

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Giáo viên · Lịch dạy"
        title="Thời khóa biểu giảng dạy"
        subtitle={currentSem ? `${currentSem.name} — ${currentSem.academicYearName} · lịch dạy hàng tuần` : 'Lịch dạy hàng tuần'}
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
          note={todayCount ? 'Xem cột được tô sáng' : 'Không có tiết dạy'} />
        <Stat icon={<EventAvailableRounded />} tone="success" label="Số tiết / tuần" value={schedule.length} />
        <Stat icon={<GroupsRounded />} tone="accent" label="Số lớp dạy" value={classes.length}
          note={classes.length ? classes.join(', ') : undefined} />
        <NextLessonButton lessons={schedule} periods={periods} mode="teacher" />
      </Box>

      <WeeklyTimetable lessons={schedule} mode="teacher" periods={periods} />
    </Box>
  );
}
