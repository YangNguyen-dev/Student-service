import { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Tooltip, TextField, MenuItem,
} from '@mui/material';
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

  const cellRule = { borderRight: `1px solid ${t.border}`, '&:last-of-type': { borderRight: 0 } };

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

      {/* Schedule Grid */}
      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{
          px: 2.5, py: 1.75, borderBottom: `2px solid ${t.rule}`,
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap',
        }}>
          <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.05rem' }}>
            Lịch học trong tuần
          </Typography>
          <Typography variant="caption" className="tabular" sx={{ color: t.muted }}>
            Hôm nay: <Box component="strong" sx={{ color: t.ink }}>{todaySchedule.length} tiết</Box>
            {' · '}Tổng: <Box component="strong" sx={{ color: t.ink }}>{totalSubjects} môn</Box>
          </Typography>
        </Box>

        <TableContainer>
          <Table size="small" sx={{ tableLayout: 'fixed', minWidth: 760, '& td, & th': cellRule }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 104 }}>Tiết</TableCell>
                {DAYS.map(d => {
                  const isToday = d.value === todayValue;
                  return (
                    <TableCell key={d.value} align="center" sx={isToday ? {
                      color: t.primary, backgroundColor: t.primarySoft,
                      borderBottom: `2px solid ${t.primary}`,
                    } : undefined}>
                      {d.label}
                      {isToday && (
                        <Box component="span" sx={{ display: 'block', fontSize: '0.62rem', letterSpacing: '0.04em', fontWeight: 500 }}>
                          Hôm nay
                        </Box>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            </TableHead>
            <TableBody>
              {PERIODS.map(p => (
                <TableRow key={p}>
                  <TableCell sx={{ backgroundColor: t.subtle }}>
                    <Typography sx={{ fontWeight: 600, color: t.ink, fontSize: '0.875rem' }}>
                      Tiết {p}
                    </Typography>
                    <Typography variant="caption" className="tabular" sx={{ color: t.faint, fontSize: '0.68rem', display: 'block' }}>
                      {PERIOD_TIMES[p]}
                    </Typography>
                  </TableCell>
                  {DAYS.map(d => {
                    const s = grid[p]?.[d.value];
                    const isToday = d.value === todayValue;
                    const isCeremony = s?.scheduleType === 'CEREMONY';
                    const title = s ? (s.subject || (isCeremony ? 'Chào cờ' : 'Sinh hoạt lớp')) : '';
                    return (
                      <TableCell key={d.value} align="center" sx={{
                        height: 64, px: 1, verticalAlign: 'middle',
                        backgroundColor: isToday ? t.primarySoft : t.paper,
                      }}>
                        {s ? (
                          <Tooltip title={`${s.subject || (isCeremony ? 'Chào cờ' : 'Sinh hoạt')}${isCeremony ? ' • Toàn trường' : ` • GV: ${s.teacherName || '—'}`}${s.roomName ? ` • Phòng ${s.roomName}` : ''}`} arrow>
                            <Box sx={{ cursor: 'default', minWidth: 0 }}>
                              <Typography variant="body2" sx={{
                                fontWeight: 700, color: s.subject ? t.ink : t.primary, fontSize: '0.84rem',
                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                              }}>
                                {title}
                              </Typography>
                              <Typography variant="caption" sx={{
                                color: t.muted, display: 'block', fontSize: '0.7rem',
                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                              }}>
                                {isCeremony ? 'Toàn trường' : (s.teacherName || '—')}
                              </Typography>
                              {s.roomName && (
                                <Typography variant="caption" sx={{ color: t.primary, display: 'block', fontSize: '0.68rem', whiteSpace: 'nowrap' }}>
                                  P. {s.roomName}
                                </Typography>
                              )}
                            </Box>
                          </Tooltip>
                        ) : null}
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
