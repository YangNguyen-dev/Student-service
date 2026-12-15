import { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
<<<<<<< HEAD
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Avatar, Grid, Chip, Tooltip,
  useTheme, TextField, MenuItem,
} from '@mui/material';
import {
  ScheduleRounded, ClassRounded, PersonRounded, AccessTimeRounded,
  TodayRounded, EventNoteRounded, SchoolRounded,
} from '@mui/icons-material';
=======
import { Box, Typography, CircularProgress, Alert, TextField, MenuItem } from '@mui/material';
import { EventAvailableRounded, MenuBookRounded, TodayRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Stat } from '../../components/ui';
import WeeklyTimetable, { NextLessonButton } from '../../components/WeeklyTimetable';
import useSchoolPeriods from '../../hooks/useSchoolPeriods';
import PageIcon from '@mui/icons-material/CalendarMonthOutlined';
>>>>>>> code/unittest

const JS_DAY = [null, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

/** Thời khóa biểu của học sinh: số liệu nhanh + lưới tuần. */
export default function StudentSchedule() {
  const t = useTokens();
  const periods = useSchoolPeriods();
  const [schedule, setSchedule] = useState([]);
  const [classroom, setClassroom] = useState(null);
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
        const [s, c, sems] = await Promise.all([
          studentService.getSchedule(),
<<<<<<< HEAD
          studentService.getClassroom(),
          studentService.getSemesters(),
        ]);
        setSchedule(s); setClassroom(c); setSemesters(sems);
        const current = sems.find(sem => sem.isCurrent);
=======
          studentService.getClassroom().catch(() => null),
          studentService.getSemesters(),
        ]);
        setSchedule(s || []); setClassroom(c); setSemesters(sems || []);
        const current = (sems || []).find((sem) => sem.isCurrent);
>>>>>>> code/unittest
        if (current) setSelectedSemester(current.id);
      } catch { setError('Không thể tải dữ liệu'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
<<<<<<< HEAD
    try {
      setSchedule(await studentService.getSchedule(semId || undefined));
    } catch { setError('Không thể tải lịch học'); }
  };

  // Build grid
  const grid = {};
  PERIODS.forEach(p => { grid[p] = {}; DAYS.forEach(d => { grid[p][d.value] = null; }); });
  schedule.forEach(s => {
    if (s.period && grid[s.period]) grid[s.period][s.dayOfWeek] = s;
  });

  // Today stats
  const todaySchedule = schedule.filter(s => s.dayOfWeek === todayValue);
  const totalSubjects = new Set(schedule.map(s => s.subject).filter(Boolean)).size;
=======
    try { setSchedule(await studentService.getSchedule(semId || undefined)); }
    catch { setError('Không thể tải lịch học'); }
  };
>>>>>>> code/unittest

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
<<<<<<< HEAD
    <Box sx={{
      animation: 'fadeIn 0.5s ease-out',
      '@keyframes fadeIn': { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'none' } },
      '@keyframes slideUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'none' } },
    }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Avatar sx={{
          width: 52, height: 52,
          background: 'linear-gradient(135deg, #06B6D4, #6C63FF)',
          boxShadow: '0 4px 20px rgba(6,182,212,0.3)',
          animation: 'slideUp 0.4s ease-out',
        }}>
          <ScheduleRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Thời khóa biểu
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Lịch học hàng tuần
          </Typography>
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
      </Box>

      {/* Summary Cards */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        {/* Classroom Card */}
        {classroom && (
          <Card sx={{
            flex: '1 1 160px', borderRadius: 3,
            animation: 'slideUp 0.5s ease-out both',
            transition: 'all 0.3s ease',
            border: '1px solid', borderColor: '#FF658425',
            '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 4px 20px rgba(255,101,132,0.2)' },
          }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ width: 40, height: 40, background: '#FF658415', color: '#FF6584' }}>
                <ClassRounded sx={{ fontSize: 20 }} />
              </Avatar>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.65rem', display: 'block', lineHeight: 1.2 }}>
                  Lớp học
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.1 }}>
                  {classroom.classroomName}
                </Typography>
                {classroom.homeroomTeacher && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, mt: 0.25 }}>
                    <PersonRounded sx={{ fontSize: 11, color: 'text.secondary' }} />
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
                      GVCN: {classroom.homeroomTeacher}
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
=======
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
>>>>>>> code/unittest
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
