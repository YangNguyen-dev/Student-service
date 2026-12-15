import { useState, useEffect } from 'react';
import { teacherService } from '../../services/teacherService';
<<<<<<< HEAD
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Avatar, Grid, Chip, Tooltip,
  useTheme, TextField, MenuItem,
} from '@mui/material';
import {
  ScheduleRounded, AccessTimeRounded, TodayRounded, ClassRounded,
  EventNoteRounded,
} from '@mui/icons-material';
=======
import { Box, Typography, CircularProgress, Alert, TextField, MenuItem } from '@mui/material';
import { EventAvailableRounded, GroupsRounded, TodayRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Stat } from '../../components/ui';
import WeeklyTimetable, { NextLessonButton } from '../../components/WeeklyTimetable';
import useSchoolPeriods from '../../hooks/useSchoolPeriods';
import PageIcon from '@mui/icons-material/CalendarMonthOutlined';
>>>>>>> code/unittest

const JS_DAY = [null, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

/** Lịch dạy của giáo viên: số liệu nhanh + lưới tuần (cả buổi sáng và buổi chiều). */
export default function TeacherSchedule() {
  const t = useTokens();
  const periods = useSchoolPeriods();
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
<<<<<<< HEAD
  const todayValue = getCurrentDayValue();
=======
>>>>>>> code/unittest
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    (async () => {
      try {
<<<<<<< HEAD
        const [s, sems] = await Promise.all([
          teacherService.getMySchedule(),
          teacherService.getSemesters(),
        ]);
        setSchedule(s); setSemesters(sems);
        const current = sems.find(sem => sem.isCurrent);
        if (current) setSelectedSemester(current.id);
      }
      catch { setError('Không thể tải lịch dạy'); }
=======
        const [s, sems] = await Promise.all([teacherService.getMySchedule(), teacherService.getSemesters()]);
        setSchedule(s || []); setSemesters(sems || []);
        const current = (sems || []).find((sem) => sem.isCurrent);
        if (current) setSelectedSemester(current.id);
      } catch { setError('Không thể tải lịch dạy'); }
>>>>>>> code/unittest
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
<<<<<<< HEAD
    try {
      setSchedule(await teacherService.getMySchedule(semId || undefined));
    } catch { setError('Không thể tải lịch dạy'); }
  };

  const grid = {};
  PERIODS.forEach(p => { grid[p] = {}; DAYS.forEach(d => { grid[p][d.value] = null; }); });
  schedule.forEach(s => { if (s.period && grid[s.period]) grid[s.period][s.dayOfWeek] = s; });

  const todaySchedule = schedule.filter(s => s.dayOfWeek === todayValue);
  const totalClasses = new Set(schedule.map(s => s.classroomName).filter(Boolean)).size;
=======
    try { setSchedule(await teacherService.getMySchedule(semId || undefined)); }
    catch { setError('Không thể tải lịch dạy'); }
  };
>>>>>>> code/unittest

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

<<<<<<< HEAD
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #10B981, #06B6D4)', boxShadow: '0 4px 20px rgba(16,185,129,0.3)' }}>
          <ScheduleRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Lịch dạy</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Thời khóa biểu giảng dạy hàng tuần</Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        {semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 200 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' ⭐' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
=======
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Box sx={{ display: 'grid', gap: 2, mb: 2.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
        <Stat icon={<TodayRounded />} tone="primary" label="Hôm nay" value={`${todayCount} tiết`}
          note={todayCount ? 'Xem cột được tô sáng' : 'Không có tiết dạy'} />
        <Stat icon={<EventAvailableRounded />} tone="success" label="Số tiết / tuần" value={schedule.length} />
        <Stat icon={<GroupsRounded />} tone="accent" label="Số lớp dạy" value={classes.length}
          note={classes.length ? classes.join(', ') : undefined} />
        <NextLessonButton lessons={schedule} periods={periods} mode="teacher" />
>>>>>>> code/unittest
      </Box>

      <WeeklyTimetable lessons={schedule} mode="teacher" periods={periods} />
    </Box>
  );
}
