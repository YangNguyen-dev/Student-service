import { useState, useEffect } from 'react';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Grid, Tooltip,
  TextField, MenuItem,
} from '@mui/material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Section, Stat } from '../../components/ui';
import PageIcon from '@mui/icons-material/CalendarMonthOutlined';

const DAYS = [
  { value: 'MONDAY', label: 'Thứ 2' },
  { value: 'TUESDAY', label: 'Thứ 3' },
  { value: 'WEDNESDAY', label: 'Thứ 4' },
  { value: 'THURSDAY', label: 'Thứ 5' },
  { value: 'FRIDAY', label: 'Thứ 6' },
  { value: 'SATURDAY', label: 'Thứ 7' },
];
const PERIODS = [1, 2, 3, 4, 5];
const PERIOD_TIMES = { 1: '7:00 - 7:45', 2: '7:55 - 8:40', 3: '9:00 - 9:45', 4: '9:55 - 10:40', 5: '10:50 - 11:35' };

const getCurrentDayValue = () => {
  const map = { 1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY', 4: 'THURSDAY', 5: 'FRIDAY', 6: 'SATURDAY' };
  return map[new Date().getDay()] || null;
};

export default function TeacherSchedule() {
  const t = useTokens();
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const todayValue = getCurrentDayValue();
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, sems] = await Promise.all([
          teacherService.getMySchedule(),
          teacherService.getSemesters(),
        ]);
        setSchedule(s); setSemesters(sems);
        const current = sems.find(sem => sem.isCurrent);
        if (current) setSelectedSemester(current.id);
      }
      catch { setError('Không thể tải lịch dạy'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    try {
      setSchedule(await teacherService.getMySchedule(semId || undefined));
    } catch { setError('Không thể tải lịch dạy'); }
  };

  const grid = {};
  PERIODS.forEach(p => { grid[p] = {}; DAYS.forEach(d => { grid[p][d.value] = null; }); });
  schedule.forEach(s => { if (s.period && grid[s.period]) grid[s.period][s.dayOfWeek] = s; });

  const todaySchedule = schedule.filter(s => s.dayOfWeek === todayValue);
  const totalClasses = new Set(schedule.map(s => s.classroomName).filter(Boolean)).size;

  const currentSem = semesters.find(s => s.id === selectedSemester);

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải lịch dạy...</Typography>
    </Box>
  );

  // Lưới thời khoá biểu như bản in: ô kẻ đều, cột "hôm nay" viền navy mảnh
  const cellBorder = `1px solid ${t.border}`;
  const gridSx = {
    tableLayout: 'fixed',
    '& .MuiTableCell-root': { border: cellBorder },
    '& .MuiTableRow-root:last-child td': { borderBottom: cellBorder },
  };

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Giáo viên · Lịch dạy"
        title="Thời khóa biểu giảng dạy"
        subtitle={currentSem ? `${currentSem.name} — ${currentSem.academicYearName} · lịch dạy hàng tuần` : 'Lịch dạy hàng tuần'}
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

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Stat label="Hôm nay" value={todaySchedule.length} note="tiết dạy" tone="primary" />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Stat label="Tổng lớp dạy" value={totalClasses} note="lớp" />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Stat label="Tổng tiết/tuần" value={schedule.length} note="tiết" />
        </Grid>
      </Grid>

      <Section title="Lịch giảng dạy chi tiết" subtitle="Buổi sáng · 5 tiết" noPadding>
        <TableContainer>
          <Table size="small" sx={gridSx}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 96 }}>Tiết</TableCell>
                {DAYS.map(d => {
                  const isToday = d.value === todayValue;
                  return (
                    <TableCell key={d.value} align="center" sx={{
                      minWidth: 110,
                      color: isToday ? t.primary : undefined,
                      backgroundColor: isToday ? t.primarySoft : undefined,
                    }}>
                      {d.label}{isToday && ' · Hôm nay'}
                    </TableCell>
                  );
                })}
              </TableRow>
            </TableHead>
            <TableBody>
              {PERIODS.map((p) => (
                <TableRow key={p}>
                  <TableCell sx={{ backgroundColor: t.subtle }}>
                    <Typography sx={{ fontWeight: 600, color: t.ink, fontSize: '0.875rem' }}>Tiết {p}</Typography>
                    <Typography variant="caption" className="tabular" sx={{ color: t.faint, fontSize: '0.68rem' }}>{PERIOD_TIMES[p]}</Typography>
                  </TableCell>
                  {DAYS.map(d => {
                    const s = grid[p]?.[d.value];
                    const isToday = d.value === todayValue;
                    const subjectLabel = s?.subject || (s?.scheduleType === 'CEREMONY' ? 'Chào cờ' : 'Sinh hoạt lớp');
                    return (
                      <TableCell key={d.value} sx={{
                        textAlign: 'center', height: 58, px: 1, py: 0.75,
                        backgroundColor: t.paper,
                        // '&&&' để thắng quy tắc kẻ ô chung của bảng
                        ...(isToday && { '&&&': { borderLeft: `1px solid ${t.primary}`, borderRight: `1px solid ${t.primary}` } }),
                      }}>
                        {s ? (
                          <Tooltip title={`${s.subject || (s.scheduleType === 'CEREMONY' ? 'Chào cờ' : 'Sinh hoạt')}${s.scheduleType === 'CEREMONY' ? ' • Toàn trường' : ` • Lớp ${s.classroomName}`}${s.roomName ? ` • Phòng ${s.roomName}` : ''}`} arrow>
                            <Box sx={{ cursor: 'default' }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: t.ink, fontSize: '0.82rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {subjectLabel}
                              </Typography>
                              <Typography variant="caption" sx={{ color: t.muted, display: 'block', fontSize: '0.7rem' }}>
                                {s.scheduleType === 'CEREMONY' ? 'Toàn trường' : (s.classroomName ? `Lớp ${s.classroomName}` : '—')}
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
      </Section>
    </Box>
  );
}
