import { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Tooltip, TextField, MenuItem,
  Chip,
} from '@mui/material';
import {
  CalendarMonthRounded, MenuBookRounded, EventAvailableRounded,
} from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader } from '../../components/ui';

const DAYS = [
  { value: 'MONDAY', label: 'Thứ 2' },
  { value: 'TUESDAY', label: 'Thứ 3' },
  { value: 'WEDNESDAY', label: 'Thứ 4' },
  { value: 'THURSDAY', label: 'Thứ 5' },
  { value: 'FRIDAY', label: 'Thứ 6' },
];

const getCurrentDayValue = () => {
  const d = new Date().getDay(); // 0=Sun
  const map = { 1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY', 4: 'THURSDAY', 5: 'FRIDAY' };
  return map[d] || null;
};

export default function StudentSchedule() {
  const t = useTokens();
  const [schedule, setSchedule] = useState([]);
  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const todayValue = getCurrentDayValue();
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, c, sems] = await Promise.all([
          studentService.getSchedule(),
          studentService.getClassroom(),
          studentService.getSemesters(),
        ]);
        setSchedule(s); setClassroom(c); setSemesters(sems);
        const current = sems.find(sem => sem.isCurrent);
        if (current) setSelectedSemester(current.id);
      } catch { setError('Không thể tải dữ liệu'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    try {
      setSchedule(await studentService.getSchedule(semId || undefined));
    } catch { setError('Không thể tải lịch học'); }
  };

  const getLessons = (day, firstPeriod, lastPeriod) => {
    const entries = schedule
      .filter((item) => item.dayOfWeek === day && item.period >= firstPeriod && item.period <= lastPeriod)
      .sort((a, b) => a.period - b.period);
    const lessons = [];
    entries.forEach((item) => {
      const lessonName = item.subject || (item.scheduleType === 'CEREMONY' ? 'Chào cờ' : 'Sinh hoạt lớp');
      const previous = lessons[lessons.length - 1];
      if (previous
        && previous.name === lessonName
        && previous.endPeriod + 1 === item.period
        && previous.teacherName === item.teacherName
        && previous.roomName === item.roomName) {
        previous.endPeriod = item.period;
      } else {
        lessons.push({
          name: lessonName,
          startPeriod: item.period,
          endPeriod: item.period,
          teacherName: item.teacherName,
          roomName: item.roomName,
        });
      }
    });
    return lessons;
  };

  // Today stats
  const todaySchedule = schedule.filter(s => s.dayOfWeek === todayValue);
  const totalSubjects = new Set(schedule.map(s => s.subject).filter(Boolean)).size;

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải lịch học...</Typography>
    </Box>
  );
  if (error) return <Alert severity="error">{error}</Alert>;

  const currentSem = semesters.find(s => String(s.id) === String(selectedSemester));
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const dateLabels = DAYS.map((_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  });
  const subtitleParts = [
    classroom?.classroomName && `Lớp ${classroom.classroomName}`,
    classroom?.homeroomTeacher && `GVCN: ${classroom.homeroomTeacher}`,
    currentSem && `${currentSem.name} — Năm học ${currentSem.academicYearName}`,
  ].filter(Boolean);

  const stats = [
    { label: 'Tiết trong tuần', value: schedule.length, icon: <CalendarMonthRounded />, tone: t.primary, soft: t.primarySoft },
    { label: 'Môn học', value: totalSubjects, icon: <MenuBookRounded />, tone: t.accent, soft: t.accentSoft },
    { label: 'Tiết hôm nay', value: todaySchedule.length, icon: <EventAvailableRounded />, tone: t.success, soft: t.successSoft },
  ];

  return (
    <Box>
      <PageHeader
        overline="Học sinh · Thời khóa biểu"
        title="Thời khóa biểu"
        subtitle={subtitleParts.length ? subtitleParts.join(' · ') : 'Lịch học hàng tuần'}
        actions={semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 220 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <Box sx={{
        display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
        gap: 1.5, mb: 2.5,
      }}>
        {stats.map((stat) => (
          <Card key={stat.label} sx={{
            p: 2, display: 'flex', alignItems: 'center', gap: 1.5,
            background: `linear-gradient(120deg, ${t.paper} 60%, ${stat.soft} 160%)`,
          }}>
            <Box sx={{
              width: 42, height: 42, borderRadius: 2, display: 'grid', placeItems: 'center',
              color: stat.tone, bgcolor: stat.soft, '& .MuiSvgIcon-root': { fontSize: 22 },
            }}>{stat.icon}</Box>
            <Box>
              <Typography variant="caption" sx={{ color: t.muted }}>{stat.label}</Typography>
              <Typography className="tabular" sx={{ color: t.ink, fontSize: '1.2rem', fontWeight: 700, lineHeight: 1.25 }}>
                {stat.value}
              </Typography>
            </Box>
          </Card>
        ))}
      </Box>

      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{
          px: { xs: 1.5, sm: 2.5 }, py: 1.75, borderBottom: `1px solid ${t.border}`,
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap',
        }}>
          <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.05rem' }}>
            Thời khóa biểu tuần
          </Typography>
          <Chip
            size="small"
            label={todayValue ? `Hôm nay · ${DAYS.find((day) => day.value === todayValue)?.label}` : 'Hôm nay · Cuối tuần'}
            sx={{ bgcolor: t.primarySoft, color: t.primary, fontWeight: 600 }}
          />
        </Box>

        <TableContainer>
          <Table size="small" sx={{
            tableLayout: 'fixed', minWidth: 640,
            '& th, & td': { borderRight: `1px solid ${t.border}`, borderBottomColor: t.border },
            '& th:last-of-type, & td:last-of-type': { borderRight: 0 },
          }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: t.subtle }}>
                <TableCell sx={{ width: '27%', color: t.muted, fontWeight: 700 }}>Thứ</TableCell>
                <TableCell align="left" sx={{ color: t.muted, fontWeight: 700 }}>Buổi sáng</TableCell>
                <TableCell align="left" sx={{ color: t.muted, fontWeight: 700 }}>Buổi chiều</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {DAYS.map((day, index) => {
                const isToday = day.value === todayValue;
                return (
                  <TableRow key={day.value} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                    <TableCell sx={{
                      color: isToday ? t.primary : t.ink,
                      fontWeight: 700,
                      backgroundColor: isToday ? t.primarySoft : 'transparent',
                    }}>
                      {day.label} ({dateLabels[index]})
                    </TableCell>
                    {[getLessons(day.value, 1, 5), getLessons(day.value, 6, 10)].map((lessons, sessionIndex) => (
                      <TableCell key={sessionIndex} sx={{
                        minHeight: 68, py: 1.25, verticalAlign: 'top',
                        backgroundColor: isToday ? (t.mode === 'dark' ? '#1d304b' : '#f5f8ff') : t.paper,
                      }}>
                        {lessons.length ? lessons.map((lesson) => {
                          const periodLabel = lesson.startPeriod === lesson.endPeriod
                            ? `${lesson.startPeriod}`
                            : `${lesson.startPeriod}-${lesson.endPeriod}`;
                          const details = [
                            lesson.teacherName && `GV: ${lesson.teacherName}`,
                            lesson.roomName && `Phòng ${lesson.roomName}`,
                          ].filter(Boolean).join(' · ');
                          return (
                            <Tooltip key={`${lesson.startPeriod}-${lesson.name}`} title={details || lesson.name} arrow>
                              <Box sx={{ mb: 0.5, '&:last-child': { mb: 0 } }}>
                                <Typography variant="body2" sx={{
                                  color: t.ink, fontWeight: 500, lineHeight: 1.55,
                                }}>
                                  {lesson.name} (Tiết {periodLabel})
                                </Typography>
                                {details && (
                                  <Typography variant="caption" sx={{ color: t.muted, display: 'block' }}>
                                    {details}
                                  </Typography>
                                )}
                              </Box>
                            </Tooltip>
                          );
                        }) : (
                          <Typography variant="body2" sx={{ color: t.faint, opacity: 0.7 }}>—</Typography>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
