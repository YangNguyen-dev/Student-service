import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
<<<<<<< HEAD
  TableHead, TableRow, CircularProgress, Alert, Avatar, Chip, Button, Grid,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, IconButton, Tooltip,
  useTheme, MenuItem,
=======
  TableHead, TableRow, CircularProgress, Alert, Button, Grid, Tabs, Tab,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
>>>>>>> code/unittest
} from '@mui/material';
import {
  VisibilityRounded, GradeRounded, ArrowBackRounded, SaveRounded,
  SpaceDashboardOutlined, GroupsRounded, StarRounded, TaskAltRounded, TrendingUpRounded, ClassRounded,
  BarChartRounded, WorkspacePremiumRounded, ReportProblemRounded, RuleRounded,
} from '@mui/icons-material';
import { useTokens, gradeColor } from '../../theme/tokens';
import { PageHeader, EmptyState, Stat, Section, BarList } from '../../components/ui';
import { fmt1, mean, pct, rankDistribution, rankOf } from './classInsights';
import { StudentShortList } from './InsightWidgets';
import { genderLabel } from '../../constants';
import PageIcon from '@mui/icons-material/AutoStoriesOutlined';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

// Các cột điểm của sổ điểm (nhãn ngắn + tên đầy đủ hiện khi rê chuột)
const SCORE_COLUMNS = [
  { field: 'oralScore', short: 'TX 1', full: 'Thường xuyên 1' },
  { field: 'quiz15Score', short: 'TX 2', full: 'Thường xuyên 2' },
  { field: 'midtermScore', short: 'GK', full: 'Giữa kỳ' },
  { field: 'finalScore', short: 'CK', full: 'Cuối kỳ' },
];

export default function TeacherTeaching() {
  const t = useTokens();
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [view, setView] = useState('list'); // 'list' | 'overview' | 'students' | 'grades'
  const navigate = useNavigate();
  const [classStats, setClassStats] = useState({}); // classId → { avg, graded, passed }
  const [overview, setOverview] = useState(null); // { students, grades } của lớp đang xem tổng quan
  const [gradeDialog, setGradeDialog] = useState({ open: false });
  const [gradeInputs, setGradeInputs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [success, setSuccess] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [cls, sems] = await Promise.all([
          teacherService.getMyClassrooms(),
          teacherService.getSemesters(),
        ]);
        setClassrooms(cls);
        setSemesters(sems);
        const current = sems.find(s => s.isCurrent);
        if (current) setSelectedSemester(current.id);
      }
      catch { setError('Không thể tải lớp học'); }
      finally { setLoading(false); }
    })();
  }, []);

  // Số liệu tóm tắt cho từng lớp (điểm môn của GV) theo học kỳ đang chọn
  useEffect(() => {
    if (!classrooms.length) return undefined;
    let alive = true;
    Promise.all(classrooms.map((c) => teacherService.getGradesByClass(c.classId, selectedSemester || undefined)
      .then((g) => [c.classId, g]).catch(() => [c.classId, []])))
      .then((pairs) => {
        if (!alive) return;
        setClassStats(Object.fromEntries(pairs.map(([id, g]) => {
          const avgs = (g || []).map((x) => x.averageScore).filter((v) => v != null);
          return [id, { avg: mean(avgs), graded: avgs.length, passed: avgs.filter((v) => v >= 5).length }];
        })));
      });
    return () => { alive = false; };
  }, [classrooms, selectedSemester]);

  const viewOverview = async (cls, semId = selectedSemester) => {
    setSelectedClass(cls); setDetailLoading(true); setView('overview');
    try {
      const [sts, grs] = await Promise.all([
        teacherService.getStudentsByClass(cls.classId),
        teacherService.getGradesByClass(cls.classId, semId || undefined),
      ]);
      setStudents(sts);
      setOverview({ students: sts, grades: grs || [] });
    } catch { setError('Không thể tải tổng quan lớp'); }
    finally { setDetailLoading(false); }
  };

  const viewStudents = async (cls) => {
    setSelectedClass(cls); setDetailLoading(true); setView('students');
    try { setStudents(await teacherService.getStudentsByClass(cls.classId)); }
    catch { setError('Không thể tải danh sách HS'); }
    finally { setDetailLoading(false); }
  };

  const viewGrades = async (cls) => {
    setSelectedClass(cls); setDetailLoading(true); setView('grades');
    try {
      const [sts, grs] = await Promise.all([
        teacherService.getStudentsByClass(cls.classId),
        teacherService.getGradesByClass(cls.classId, selectedSemester || undefined),
      ]);
      const gradeMap = {};
      grs.forEach((g) => { gradeMap[g.studentId] = g; });
      setGrades(sts.map((s) => {
        const g = gradeMap[s.studentId];
        const oral = g?.oralScore ?? null;
        const quiz = g?.quiz15Score ?? null;
        const mid = g?.midtermScore ?? null;
        const fin = g?.finalScore ?? null;
        const scores = [oral, quiz, mid, fin];
        const hasAny = scores.some((v) => v != null);
        const avg = hasAny ? scores.reduce((a, b) => a + (b ?? 0), 0) / 4 : null;
        return {
          studentId: s.studentId,
          studentCode: s.studentCode,
          studentName: s.fullName || s.username,
          oralScore: oral, quiz15Score: quiz, midtermScore: mid, finalScore: fin,
          averageScore: avg,
        };
      }));
    } catch { setError('Không thể tải bảng điểm'); }
    finally { setDetailLoading(false); }
  };

  const openGradeInput = async () => {
    // Fetch existing grades to pre-fill
    let existingGrades = [];
    try {
      existingGrades = await teacherService.getGradesByClass(selectedClass.classId, selectedSemester || undefined);
    } catch { /* ignore */ }
    const gradeMap = {};
    existingGrades.forEach((g) => { gradeMap[g.studentId] = g; });

    const list = students.length > 0 ? students : await teacherService.getStudentsByClass(selectedClass.classId);
    if (students.length === 0) setStudents(list);

    setGradeInputs(list.map((s) => {
      const existing = gradeMap[s.studentId];
      return {
        studentId: s.studentId, fullName: s.fullName || s.username, studentCode: s.studentCode,
        oralScore: existing?.oralScore ?? '', quiz15Score: existing?.quiz15Score ?? '',
        midtermScore: existing?.midtermScore ?? '', finalScore: existing?.finalScore ?? '',
      };
    }));
    setSaveError('');
    setGradeDialog({ open: true });
  };

  const handleGradeChange = (idx, field, value) => {
    const v = value === '' ? '' : Math.min(10, Math.max(0, parseFloat(value) || 0));
    setGradeInputs((prev) => prev.map((g, i) => i === idx ? { ...g, [field]: v } : g));
  };

  const handleSaveGrades = async () => {
    if (gradeLocked) return;
    setSaving(true); setError(''); setSaveError('');
    try {
      const payload = gradeInputs
        .filter((g) => g.oralScore !== '' || g.quiz15Score !== '' || g.midtermScore !== '' || g.finalScore !== '')
        .map((g) => ({
          studentId: g.studentId,
          oralScore: g.oralScore === '' ? null : g.oralScore,
          quiz15Score: g.quiz15Score === '' ? null : g.quiz15Score,
          midtermScore: g.midtermScore === '' ? null : g.midtermScore,
          finalScore: g.finalScore === '' ? null : g.finalScore,
        }));
      await teacherService.inputGrades(selectedClass.classId, payload, selectedSemester || undefined);
      setGradeDialog({ open: false });
      setSuccess('Nhập điểm thành công!');
      setTimeout(() => setSuccess(''), 3000);
      viewGrades(selectedClass);
    } catch (err) {
      // Giữ hộp thoại mở để không mất điểm vừa nhập; hiện lỗi thật từ server (vd: sổ điểm đã khóa)
      setSaveError(err.response?.data?.message || 'Nhập điểm thất bại');
    }
    finally { setSaving(false); }
  };

  const currentSem = semesters.find(s => s.id === selectedSemester);
  const semLabel = currentSem ? `${currentSem.name} — ${currentSem.academicYearName}` : '';
  // Không chọn học kỳ → BE ghi điểm vào học kỳ hiện tại, nên kiểm tra khóa sổ theo học kỳ đó
  const lockSem = currentSem || semesters.find(s => s.isCurrent);
  const gradeLocked = !!lockSem?.isGradeLocked;
  const lockSemLabel = lockSem ? `${lockSem.name} — ${lockSem.academicYearName}` : '';

  // Bảng kẻ ô như sổ điểm giấy
  const ruledTable = {
    '& .MuiTableCell-root': { borderRight: `1px solid ${t.border}` },
    '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
  };

  const lockNotice = gradeLocked ? (
    <Alert severity="warning" variant="outlined" sx={{ mb: 2, borderColor: t.border, color: t.ink, backgroundColor: t.paper }}>
      {lockSemLabel} đã khóa sổ điểm{lockSem.gradeLockDate ? ` (từ ngày ${formatDate(lockSem.gradeLockDate)})` : ''}. Không thể nhập hoặc sửa điểm.
    </Alert>
  ) : null;

  const semesterSelect = (onChange, minWidth = 220) => semesters.length > 0 && (
    <TextField select label="Học kỳ" value={selectedSemester} size="small"
      onChange={onChange}
      sx={{ minWidth }}>
      {semesters.map(s => (
        <MenuItem key={s.id} value={s.id}>
          {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
        </MenuItem>
      ))}
    </TextField>
  );

  const backButton = (
    <Button variant="outlined" startIcon={<ArrowBackRounded />} onClick={() => setView('list')} sx={{ color: t.muted }}>
      Danh sách lớp
    </Button>
  );

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải lớp học...</Typography>
    </Box>
  );

  const loadingBox = <Box sx={{ p: 6, textAlign: 'center' }}><CircularProgress size={28} /></Box>;

  return (
    <Box>
      {view === 'list' && (
        <PageHeader icon={<PageIcon />}
          overline="Giáo viên · Giảng dạy"
          title="Lớp dạy học"
          subtitle={`${classrooms.length} lớp · Quản lý danh sách và sổ điểm${semLabel ? ` · ${semLabel}` : ''}`}
          actions={semesterSelect((e) => setSelectedSemester(e.target.value))}
        />
      )}
      {view === 'overview' && (
        <PageHeader icon={<PageIcon />}
          overline="Giáo viên · Giảng dạy"
          title={`Tổng quan lớp ${selectedClass?.classroomName || ''}`}
          subtitle={[semLabel && `Học kỳ: ${semLabel}`, selectedClass?.homeroomTeacher && `GVCN: ${selectedClass.homeroomTeacher}`].filter(Boolean).join(' · ') || undefined}
          actions={<>
            {backButton}
            {semesterSelect((e) => { setSelectedSemester(e.target.value); if (selectedClass) viewOverview(selectedClass, e.target.value); }, 200)}
          </>}
        />
      )}
      {view !== 'list' && selectedClass && (
        <Tabs value={view} sx={{ mb: 2.25 }} onChange={(_, v) => {
          if (v === 'overview') viewOverview(selectedClass);
          else if (v === 'students') viewStudents(selectedClass);
          else viewGrades(selectedClass);
        }}>
          <Tab value="overview" icon={<SpaceDashboardOutlined fontSize="small" />} iconPosition="start" label="Tổng quan" />
          <Tab value="students" icon={<VisibilityRounded fontSize="small" />} iconPosition="start" label="Danh sách học sinh" />
          <Tab value="grades" icon={<GradeRounded fontSize="small" />} iconPosition="start" label="Sổ điểm" />
        </Tabs>
      )}
      {view === 'students' && (
        <PageHeader icon={<PageIcon />}
          overline="Giáo viên · Giảng dạy"
          title={`Học sinh lớp ${selectedClass?.classroomName || ''}`}
          subtitle={`Sĩ số: ${students.length} học sinh`}
          actions={<>
            {backButton}
            <Button variant="contained" startIcon={<GradeRounded />} onClick={() => viewGrades(selectedClass)}>Xem điểm</Button>
          </>}
        />
      )}
      {view === 'grades' && (
        <PageHeader icon={<PageIcon />}
          overline="Giáo viên · Sổ điểm"
          title={`Điểm lớp ${selectedClass?.classroomName || ''}`}
          subtitle={semLabel ? `Học kỳ đang xem: ${semLabel}` : undefined}
          actions={<>
            {backButton}
            {semesterSelect((e) => { setSelectedSemester(e.target.value); if (selectedClass) viewGrades(selectedClass); }, 200)}
            <Button variant="contained" startIcon={<GradeRounded />} onClick={openGradeInput} disabled={gradeLocked}>
              {gradeLocked ? 'Sổ điểm đã khóa' : 'Nhập / Sửa điểm'}
            </Button>
          </>}
        />
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {view === 'list' && (
<<<<<<< HEAD
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
            <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #06B6D4, #6C63FF)', boxShadow: '0 4px 20px rgba(6,182,212,0.3)' }}>
              <ClassRounded sx={{ fontSize: 28 }} />
            </Avatar>
            <Box>
              <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Lớp dạy học</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{classrooms.length} lớp • Quản lý điểm và danh sách</Typography>
            </Box>
            <Box sx={{ flex: 1 }} />
            {semesters.length > 0 && (
              <TextField select label="Học kỳ" value={selectedSemester} size="small"
                onChange={(e) => setSelectedSemester(e.target.value)}
                sx={{ minWidth: 200 }}>
                {semesters.map(s => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name} — {s.academicYearName}{s.isCurrent ? ' ⭐' : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
          <Grid container spacing={2}>
            {classrooms.map((c, i) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={c.classId}>
                <Card sx={{
                  borderRadius: 3, overflow: 'hidden', position: 'relative',
                  animation: `slideUp 0.5s ease-out ${i * 0.1}s both`,
                  transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': { content: '""', position: 'absolute', top: 0, left: 0, width: '100%', height: 3, background: `linear-gradient(90deg, #06B6D4, #6C63FF)`, opacity: 0, transition: 'opacity 0.3s' },
                  '&:hover': { transform: 'translateY(-6px)', boxShadow: '0 12px 35px rgba(108,99,255,0.15)', '&::before': { opacity: 1 } },
                }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                      <Avatar sx={{ width: 42, height: 42, background: '#06B6D415', color: '#06B6D4' }}><ClassRounded /></Avatar>
                      <Box>
                        <Typography variant="h6" sx={{ color: 'text.primary', fontWeight: 700 }}>{c.classroomName}</Typography>
                        {c.homeroomTeacher && <Typography variant="caption" sx={{ color: 'text.secondary' }}>GVCN: {c.homeroomTeacher}</Typography>}
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" startIcon={<VisibilityRounded />} onClick={() => viewStudents(c)} sx={{ color: '#6C63FF', fontWeight: 600 }}>Danh sách</Button>
                      <Button size="small" startIcon={<GradeRounded />} onClick={() => viewGrades(c)} sx={{ color: '#10B981', fontWeight: 600 }}>Điểm</Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
=======
        classrooms.length === 0 ? (
          <Card><EmptyState title="Chưa được phân công lớp dạy" /></Card>
        ) : (
          <>
            <TeachingSummary classrooms={classrooms} classStats={classStats} />
            <Grid container spacing={2}>
              {classrooms.map((c) => {
                const st = classStats[c.classId];
                return (
                  <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={c.classId}>
                    <Card sx={{ height: '100%', '&:hover': { borderColor: t.primary } }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Box sx={{
                            width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0,
                            color: '#3B6FE0', backgroundColor: t.isDark ? 'rgba(255,255,255,.06)' : '#E7EFFF',
                          }}><ClassRounded /></Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="h5" sx={{ color: t.ink, lineHeight: 1.2 }}>Lớp {c.classroomName}</Typography>
                            <Typography variant="body2" noWrap sx={{ color: t.muted }}>
                              {c.homeroomTeacher ? `GVCN: ${c.homeroomTeacher}` : 'Chưa có GVCN'}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', mt: 2, textAlign: 'center' }}>
                          {[
                            { label: 'Sĩ số', value: c.studentCount ?? '—' },
                            { label: 'Điểm TB môn', value: fmt1(st?.avg), color: rankOf(st?.avg)?.color },
                            { label: 'Tỉ lệ đạt', value: st?.graded ? `${pct(st.passed, st.graded)}%` : '—' },
                          ].map((m, i) => (
                            <Box key={m.label} sx={{ borderLeft: i ? `1px solid ${t.border}` : 'none' }}>
                              <Typography className="tabular" sx={{ fontWeight: 700, fontSize: '1.15rem', color: m.color || t.ink }}>{m.value}</Typography>
                              <Typography variant="caption" sx={{ color: t.muted }}>{m.label}</Typography>
                            </Box>
                          ))}
                        </Box>
                        <Box sx={{ display: 'flex', gap: 0.5, mt: 2, pt: 1.5, borderTop: `1px solid ${t.border}`, flexWrap: 'wrap' }}>
                          <Button size="small" variant="contained" startIcon={<SpaceDashboardOutlined />} onClick={() => viewOverview(c)}>Tổng quan</Button>
                          <Button size="small" startIcon={<VisibilityRounded />} onClick={() => viewStudents(c)}>Danh sách</Button>
                          <Button size="small" startIcon={<GradeRounded />} onClick={() => viewGrades(c)}>Sổ điểm</Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </>
        )
      )}

      {view === 'overview' && (
        detailLoading || !overview ? <Card>{loadingBox}</Card> : (
          <ClassOverview data={overview} onOpen={(id) => navigate(`/teacher/students/${id}`)} onGrades={() => viewGrades(selectedClass)} />
        )
>>>>>>> code/unittest
      )}

      {view === 'students' && (
        <Card>
          {detailLoading ? loadingBox : (
            <TableContainer><Table sx={ruledTable}>
              <TableHead><TableRow>
                <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
                <TableCell>Mã HS</TableCell>
                <TableCell>Họ và tên</TableCell>
                <TableCell align="center">Giới tính</TableCell>
                <TableCell align="center">Ngày sinh</TableCell>
                <TableCell>Email</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {students.length === 0 ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: t.muted }}>Không có học sinh</TableCell></TableRow> :
                  students.map((s, idx) => (
                    <TableRow key={s.studentId} hover>
                      <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{idx + 1}</TableCell>
                      <TableCell className="tabular" sx={{ color: t.muted }}>{s.studentCode || '—'}</TableCell>
                      <TableCell>
                        <Typography component="span" onClick={() => navigate(`/teacher/students/${s.studentId}`)} sx={{
                          color: t.primary, fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer', '&:hover': { textDecoration: 'underline' },
                        }}>{s.fullName || s.username}</Typography>
                      </TableCell>
                      <TableCell align="center" sx={{ color: t.muted }}>{genderLabel(s.gender)}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{formatDate(s.dateOfBirth)}</TableCell>
                      <TableCell sx={{ color: t.muted }}>{s.email || '—'}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table></TableContainer>
          )}
        </Card>
      )}

      {view === 'grades' && (
        <>
<<<<<<< HEAD
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3, flexWrap: 'wrap' }}>
            <IconButton onClick={() => setView('list')} sx={{ color: 'text.secondary' }}><ArrowBackRounded /></IconButton>
            <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 700 }}>Điểm lớp {selectedClass?.classroomName}</Typography>
            <Box sx={{ flex: 1 }} />
            {semesters.length > 0 && (
              <TextField select label="Học kỳ" value={selectedSemester} size="small"
                onChange={(e) => { setSelectedSemester(e.target.value); if (selectedClass) viewGrades(selectedClass); }}
                sx={{ minWidth: 180 }}>
                {semesters.map(s => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name} — {s.academicYearName}{s.isCurrent ? ' ⭐' : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <Button variant="contained" startIcon={<GradeRounded />} onClick={openGradeInput}>Nhập / Sửa điểm</Button>
          </Box>
=======
          {lockNotice}
>>>>>>> code/unittest
          <Card>
            {detailLoading ? loadingBox : (
              <TableContainer><Table sx={ruledTable}>
                <TableHead><TableRow>
                  <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
                  <TableCell>Mã HS</TableCell>
                  <TableCell>Họ và tên</TableCell>
                  {SCORE_COLUMNS.map(c => (
                    <TableCell key={c.field} align="center" title={c.full} sx={{ width: 80 }}>{c.short}</TableCell>
                  ))}
                  <TableCell align="center" title="Trung bình" sx={{ width: 80 }}>TB</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {grades.length === 0 ? <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6, color: t.muted }}>Không có học sinh</TableCell></TableRow> :
                    grades.map((g, i) => (
                      <TableRow key={g.studentId} hover>
                        <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{i + 1}</TableCell>
                        <TableCell className="tabular" sx={{ color: t.muted }}>{g.studentCode || '—'}</TableCell>
                        <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{g.studentName}</TableCell>
                        {SCORE_COLUMNS.map(c => (
                          <TableCell key={c.field} align="center" className="tabular" sx={{ color: g[c.field] != null ? t.ink : t.faint }}>
                            {g[c.field] ?? '—'}
                          </TableCell>
                        ))}
                        <TableCell align="center" className="tabular" sx={{ color: gradeColor(g.averageScore, t), fontWeight: 700 }}>
                          {g.averageScore != null ? g.averageScore.toFixed(2) : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table></TableContainer>
            )}
          </Card>
          <Typography variant="caption" sx={{ color: t.faint, display: 'block', mt: 1 }}>
            TX: điểm thường xuyên · GK: giữa kỳ · CK: cuối kỳ · TB: trung bình (điểm dưới 5 ghi màu đỏ).
          </Typography>
        </>
      )}

      {/* Grade Input Dialog */}
      <Dialog open={gradeDialog.open} onClose={() => setGradeDialog({ open: false })} maxWidth="md" fullWidth>
        <DialogTitle>
          Nhập điểm — lớp {selectedClass?.classroomName}
          {semLabel && (
            <Typography component="div" variant="body2" sx={{ color: t.muted, fontFamily: 'inherit', mt: 0.25 }}>
              {semLabel}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {lockNotice}
          {saveError && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError('')}>{saveError}</Alert>}
          <TableContainer sx={{ border: `1px solid ${t.border}` }}><Table size="small" sx={ruledTable}>
            <TableHead><TableRow>
              <TableCell align="center" sx={{ width: 48 }}>STT</TableCell>
              <TableCell>Mã HS</TableCell>
              <TableCell>Họ và tên</TableCell>
              {SCORE_COLUMNS.map(c => (
                <TableCell key={c.field} align="center" title={c.full}>{c.short}</TableCell>
              ))}
            </TableRow></TableHead>
            <TableBody>
              {gradeInputs.map((g, i) => (
                <TableRow key={g.studentId}>
                  <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{i + 1}</TableCell>
                  <TableCell className="tabular" sx={{ color: t.muted }}>{g.studentCode || '—'}</TableCell>
                  <TableCell sx={{ color: t.ink }}>{g.fullName}</TableCell>
                  {SCORE_COLUMNS.map(({ field: f }) => (
                    <TableCell key={f} align="center" sx={{ py: 0.5, px: 1 }}>
                      <TextField size="small" type="number" value={g[f]} onChange={(e) => handleGradeChange(i, f, e.target.value)}
                        disabled={gradeLocked}
                        inputProps={{ min: 0, max: 10, step: 0.1, className: 'tabular' }}
                        sx={{
                          width: 72,
                          '& .MuiOutlinedInput-input': {
                            py: 0.6, px: 1, textAlign: 'center', fontSize: '0.875rem',
                            color: g[f] !== '' && Number(g[f]) < 5 ? t.accent : t.ink,
                          },
                        }} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table></TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGradeDialog({ open: false })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSaveGrades} variant="contained" startIcon={<SaveRounded />} disabled={saving || gradeLocked}>
            {saving ? <CircularProgress size={20} /> : 'Lưu điểm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/** Dải số liệu chung của các lớp giảng dạy (môn của giáo viên, học kỳ đang chọn). */
function TeachingSummary({ classrooms, classStats }) {
  const stats = Object.values(classStats);
  const graded = stats.reduce((a, s) => a + s.graded, 0);
  const passed = stats.reduce((a, s) => a + s.passed, 0);
  const weighted = graded ? stats.reduce((a, s) => a + (s.avg ?? 0) * s.graded, 0) / graded : null;
  const totalStudents = classrooms.reduce((a, c) => a + (c.studentCount || 0), 0);
  const best = classrooms
    .map((c) => ({ name: c.classroomName, avg: classStats[c.classId]?.avg }))
    .filter((c) => c.avg != null)
    .sort((a, b) => b.avg - a.avg)[0];
  return (
    <Box sx={{ display: 'grid', gap: 2, mb: 2.5, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
      <Stat icon={<ClassRounded />} tone="primary" label="Số lớp giảng dạy" value={classrooms.length} />
      <Stat icon={<GroupsRounded />} tone="accent" label="Tổng số học sinh" value={totalStudents} note={`${graded} em đã có điểm`} />
      <Stat icon={<StarRounded />} tone="warning" label="Điểm TB môn (chung)" value={fmt1(weighted)}
        note={weighted != null ? `Xếp loại ${rankOf(weighted)?.label}` : 'Chưa có điểm'} />
      <Stat icon={<TaskAltRounded />} tone="success" label="Tỉ lệ đạt (≥ 5,0)" value={graded ? `${pct(passed, graded)}%` : '—'}
        note={best ? `Cao nhất: lớp ${best.name} (${fmt1(best.avg)})` : undefined} />
    </Box>
  );
}

/** Tổng quan một lớp: điểm môn của giáo viên theo học kỳ. */
function ClassOverview({ data, onOpen, onGrades }) {
  const t = useTokens();
  const byStudent = Object.fromEntries(data.grades.map((g) => [g.studentId, g]));
  const rows = data.students.map((s) => {
    const g = byStudent[s.studentId];
    return { id: s.studentId, name: s.fullName || s.username, code: s.studentCode, avg: g?.averageScore ?? null, g };
  });
  const graded = rows.filter((r) => r.avg != null);
  const avg = mean(graded.map((r) => r.avg));
  const passed = graded.filter((r) => r.avg >= 5).length;
  const sorted = [...graded].sort((a, b) => b.avg - a.avg);
  const columns = [
    { field: 'oralScore', label: 'Thường xuyên 1' }, { field: 'quiz15Score', label: 'Thường xuyên 2' },
    { field: 'midtermScore', label: 'Giữa kỳ' }, { field: 'finalScore', label: 'Cuối kỳ' },
  ].map((c) => {
    const v = mean(rows.map((r) => r.g?.[c.field]));
    return { label: c.label, value: v ?? 0, display: fmt1(v), color: rankOf(v)?.color };
  });
  const missing = rows.filter((r) => !r.g || ['oralScore', 'quiz15Score', 'midtermScore', 'finalScore'].some((f) => r.g[f] == null)).length;
  const toItem = (r) => ({ id: r.id, name: r.name, code: r.code, value: fmt1(r.avg), tone: rankOf(r.avg)?.tone, note: rankOf(r.avg)?.label });

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
        <Stat icon={<GroupsRounded />} tone="primary" label="Sĩ số" value={rows.length} note={`${graded.length} em đã có điểm TB`} />
        <Stat icon={<StarRounded />} tone="warning" label="Điểm TB môn" value={fmt1(avg)} note={avg != null ? `Xếp loại ${rankOf(avg)?.label}` : 'Chưa có điểm'} />
        <Stat icon={<TaskAltRounded />} tone="success" label="Tỉ lệ đạt (≥ 5,0)" value={graded.length ? `${pct(passed, graded.length)}%` : '—'}
          note={`${passed}/${graded.length} học sinh`} />
        <Box role="button" tabIndex={0} onClick={onGrades} onKeyDown={(e) => { if (e.key === 'Enter') onGrades(); }} sx={{ cursor: 'pointer' }}>
          <Stat icon={<RuleRounded />} tone="error" label="Còn thiếu cột điểm" value={missing} note="Bấm để mở sổ điểm" />
        </Box>
      </Box>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <Section title="Phân bố kết quả" icon={<BarChartRounded />} sx={{ height: '100%' }}>
          <BarList items={rankDistribution(rows.map((r) => r.avg))} max={Math.max(1, rows.length)} />
        </Section>
        <Section title="Điểm trung bình theo cột điểm" icon={<TrendingUpRounded />} sx={{ height: '100%' }}>
          <BarList items={columns} max={10} />
          <Typography variant="caption" sx={{ color: t.faint, display: 'block', mt: 1.5 }}>Thang điểm 10, tính trên các học sinh đã có điểm ở cột đó.</Typography>
        </Section>
      </Box>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <StudentShortList title="Điểm cao nhất" icon={<WorkspacePremiumRounded />} iconColor="#F5A524"
          items={sorted.slice(0, 5).map(toItem)} onOpen={onOpen} emptyText="Chưa có điểm." />
        <StudentShortList title="Cần hỗ trợ (dưới 5,0)" icon={<ReportProblemRounded />} iconColor="#D93D42"
          items={sorted.filter((r) => r.avg < 5).reverse().slice(0, 6).map(toItem)} onOpen={onOpen}
          emptyText="Không có học sinh dưới trung bình." />
      </Box>
    </Box>
  );
}
