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
  { value: 'MONDAY', label: 'Thứ 2', short: 'T2' },
  { value: 'TUESDAY', label: 'Thứ 3', short: 'T3' },
  { value: 'WEDNESDAY', label: 'Thứ 4', short: 'T4' },
  { value: 'THURSDAY', label: 'Thứ 5', short: 'T5' },
  { value: 'FRIDAY', label: 'Thứ 6', short: 'T6' },
  { value: 'SATURDAY', label: 'Thứ 7', short: 'T7' },
];
const PERIODS = [1, 2, 3, 4, 5];

const PERIOD_TIMES = {
  1: '7:00 - 7:45',
  2: '7:55 - 8:40',
  3: '9:00 - 9:45',
  4: '9:55 - 10:40',
  5: '10:50 - 11:35',
};

const getCurrentDayValue = () => {
  const d = new Date().getDay(); // 0=Sun
  const map = { 1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY', 4: 'THURSDAY', 5: 'FRIDAY', 6: 'SATURDAY' };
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

  // Build grid
  const grid = {};
  PERIODS.forEach(p => { grid[p] = {}; DAYS.forEach(d => { grid[p][d.value] = null; }); });
  schedule.forEach(s => {
    if (s.period && grid[s.period]) grid[s.period][s.dayOfWeek] = s;
  });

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

  const currentSem = semesters.find(s => s.id === selectedSemester);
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
            Lịch học trong tuần
          </Typography>
          <Chip
            size="small"
            label={todayValue ? `Hôm nay · ${DAYS.find((day) => day.value === todayValue)?.label}` : 'Hôm nay · Chủ nhật'}
            sx={{ bgcolor: t.primarySoft, color: t.primary, fontWeight: 600 }}
          />
        </Box>

        <TableContainer>
          <Table size="small" sx={{
            tableLayout: 'fixed', minWidth: 920,
            '& th, & td': { borderRight: `1px solid ${t.border}`, borderBottomColor: t.border },
            '& th:last-of-type, & td:last-of-type': { borderRight: 0 },
          }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: t.subtle }}>
                <TableCell sx={{ width: 116, color: t.muted, fontWeight: 700 }}>Tiết học</TableCell>
                {DAYS.map(d => {
                  const isToday = d.value === todayValue;
                  return (
                    <TableCell key={d.value} align="center" sx={{
                      color: isToday ? t.primary : t.ink,
                      backgroundColor: isToday ? t.primarySoft : 'transparent',
                      borderBottom: isToday ? `2px solid ${t.primary}` : undefined,
                    }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{d.label}</Typography>
                      {isToday && <Typography variant="caption" sx={{ color: t.primary, fontWeight: 600 }}>Hôm nay</Typography>}
                    </TableCell>
                  );
                })}
              </TableRow>
            </TableHead>
            <TableBody>
              {PERIODS.map(p => (
                <TableRow key={p}>
                  <TableCell sx={{ backgroundColor: t.subtle, px: 1.5 }}>
                    <Typography sx={{ fontWeight: 700, color: t.ink, fontSize: '0.84rem' }}>Tiết {p}</Typography>
                    <Typography variant="caption" className="tabular" sx={{ color: t.faint, fontSize: '0.68rem', display: 'block' }}>
                      {PERIOD_TIMES[p]}
                    </Typography>
                  </TableCell>
                  {DAYS.map(d => {
                    const s = grid[p]?.[d.value];
                    const isToday = d.value === todayValue;
                    const isCeremony = s?.scheduleType === 'CEREMONY';
                    const isHomeroom = s?.scheduleType === 'HOMEROOM';
                    const title = s ? (s.subject || (isCeremony ? 'Chào cờ' : 'Sinh hoạt lớp')) : '';
                    return (
                      <TableCell key={d.value} align="center" sx={{
                        height: 82, px: 0.75, py: 0.75, verticalAlign: 'middle',
                        backgroundColor: isToday ? (t.mode === 'dark' ? '#1d304b' : '#f5f8ff') : t.paper,
                      }}>
                        {s ? (
                          <Tooltip title={`${s.subject || (isCeremony ? 'Chào cờ' : 'Sinh hoạt')}${isCeremony ? ' • Toàn trường' : ` • GV: ${s.teacherName || '—'}`}${s.roomName ? ` • Phòng ${s.roomName}` : ''}`} arrow>
                            <Box sx={{
                              cursor: 'default', minWidth: 0, p: 1, textAlign: 'left', borderRadius: 1.5,
                              borderLeft: `3px solid ${isCeremony ? t.warning : isHomeroom ? t.accent : t.primary}`,
                              backgroundColor: isCeremony ? t.warningSoft : isHomeroom ? t.accentSoft : t.primarySoft,
                              transition: 'transform .16s ease, box-shadow .16s ease',
                              '&:hover': { transform: 'translateY(-1px)', boxShadow: `0 4px 12px ${t.primary}18` },
                            }}>
                              <Typography variant="body2" sx={{
                                fontWeight: 700, color: s.subject ? t.ink : t.primary, fontSize: '0.78rem',
                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                              }}>
                                {title}
                              </Typography>
                              <Typography variant="caption" sx={{
                                color: t.muted, display: 'block', fontSize: '0.67rem',
                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                              }}>
                                {isCeremony ? 'Toàn trường' : (s.teacherName || (isHomeroom ? 'Sinh hoạt lớp' : ''))}
                                {s.roomName ? ` · P.${s.roomName}` : ''}
                              </Typography>
                            </Box>
                          </Tooltip>
                        ) : (
                          <Typography variant="caption" sx={{ color: t.faint, opacity: 0.55 }}>—</Typography>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
