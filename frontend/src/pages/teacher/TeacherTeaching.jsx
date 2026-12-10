import { useState, useEffect } from 'react';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Button, Grid,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
} from '@mui/material';
import {
  VisibilityRounded, GradeRounded, ArrowBackRounded, SaveRounded,
} from '@mui/icons-material';
import { useTokens, gradeColor } from '../../theme/tokens';
import { PageHeader, EmptyState } from '../../components/ui';
import { genderLabel } from '../../constants';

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
  const [view, setView] = useState('list'); // 'list' | 'students' | 'grades'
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
        <PageHeader
          overline="Giáo viên · Giảng dạy"
          title="Lớp dạy học"
          subtitle={`${classrooms.length} lớp · Quản lý danh sách và sổ điểm${semLabel ? ` · ${semLabel}` : ''}`}
          actions={semesterSelect((e) => setSelectedSemester(e.target.value))}
        />
      )}
      {view === 'students' && (
        <PageHeader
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
        <PageHeader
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
        classrooms.length === 0 ? (
          <Card><EmptyState title="Chưa được phân công lớp dạy" /></Card>
        ) : (
          <Grid container spacing={2}>
            {classrooms.map((c) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={c.classId}>
                <Card sx={{ height: '100%', '&:hover': { borderColor: t.primary } }}>
                  <CardContent>
                    <Typography variant="overline" component="div" sx={{ color: t.muted }}>Lớp</Typography>
                    <Typography variant="h5" sx={{ color: t.ink, lineHeight: 1.2 }}>{c.classroomName}</Typography>
                    <Typography variant="body2" sx={{ color: t.muted, mt: 0.5, minHeight: 20 }}>
                      {c.homeroomTeacher ? `GVCN: ${c.homeroomTeacher}` : ''}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, mt: 2, pt: 1.5, borderTop: `1px solid ${t.border}` }}>
                      <Button size="small" startIcon={<VisibilityRounded />} onClick={() => viewStudents(c)}>Danh sách</Button>
                      <Button size="small" startIcon={<GradeRounded />} onClick={() => viewGrades(c)}>Điểm</Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )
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
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{s.fullName || s.username}</TableCell>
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
          {lockNotice}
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
