import { useState, useEffect } from 'react';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Button, Grid,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
} from '@mui/material';
import {
  VisibilityRounded, GradeRounded, ArrowBackRounded, SaveRounded,
} from '@mui/icons-material';
import { useTokens, gradeColor } from '../../theme/tokens';
import { PageHeader, EmptyState } from '../../components/ui';
import PageIcon from '@mui/icons-material/ClassOutlined';

export default function TeacherClassrooms() {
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
  const [success, setSuccess] = useState('');

  useEffect(() => {
    (async () => {
      try { setClassrooms(await teacherService.getMyClassrooms()); }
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
    try { setGrades(await teacherService.getGradesByClass(cls.classId)); }
    catch { setError('Không thể tải bảng điểm'); }
    finally { setDetailLoading(false); }
  };

  const openGradeInput = () => {
    setGradeInputs(students.map((s) => ({
      studentId: s.studentId, fullName: s.username,
      oralScore: '', quiz15Score: '', midtermScore: '', finalScore: '',
    })));
    setGradeDialog({ open: true });
  };

  const handleGradeChange = (idx, field, value) => {
    const v = value === '' ? '' : Math.min(10, Math.max(0, parseFloat(value) || 0));
    setGradeInputs((prev) => prev.map((g, i) => i === idx ? { ...g, [field]: v } : g));
  };

  const handleSaveGrades = async () => {
    setSaving(true); setError('');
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
      await teacherService.inputGrades(selectedClass.classId, payload);
      setGradeDialog({ open: false });
      setSuccess('Nhập điểm thành công!');
      setTimeout(() => setSuccess(''), 3000);
      viewGrades(selectedClass);
    } catch { setError('Nhập điểm thất bại'); }
    finally { setSaving(false); }
  };

  // Bảng kẻ ô như sổ điểm giấy
  const ruledTable = {
    '& .MuiTableCell-root': { borderRight: `1px solid ${t.border}` },
    '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
  };

  const backButton = (
    <Button variant="outlined" startIcon={<ArrowBackRounded />} onClick={() => setView('list')} sx={{ color: t.muted }}>
      Danh sách lớp
    </Button>
  );

  const loadingBox = <Box sx={{ p: 6, textAlign: 'center' }}><CircularProgress size={28} /></Box>;

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải lớp học...</Typography>
    </Box>
  );

  return (
    <Box>
      {view === 'list' && (
        <PageHeader icon={<PageIcon />} overline="Giáo viên · Lớp học" title="Lớp học của tôi" subtitle={`${classrooms.length} lớp`} />
      )}
      {view === 'students' && (
        <PageHeader icon={<PageIcon />}
          overline="Giáo viên · Lớp học"
          title={`Học sinh lớp ${selectedClass?.classroomName || ''}`}
          subtitle={`Sĩ số: ${students.length} học sinh`}
          actions={<>
            {backButton}
            <Button variant="contained" startIcon={<GradeRounded />} onClick={openGradeInput}>Nhập điểm</Button>
          </>}
        />
      )}
      {view === 'grades' && (
        <PageHeader icon={<PageIcon />}
          overline="Giáo viên · Sổ điểm"
          title={`Điểm lớp ${selectedClass?.classroomName || ''}`}
          actions={backButton}
        />
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {view === 'list' && (
        classrooms.length === 0 ? (
          <Card><EmptyState title="Chưa được phân công lớp nào" /></Card>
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
                <TableCell align="center" sx={{ width: 80 }}>ID</TableCell>
                <TableCell>Họ tên</TableCell>
                <TableCell align="center">Ngày sinh</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {students.length === 0 ? <TableRow><TableCell colSpan={3} align="center" sx={{ py: 6, color: t.muted }}>Không có HS</TableCell></TableRow> :
                  students.map((s) => (
                    <TableRow key={s.studentId} hover>
                      <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{s.studentId}</TableCell>
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{s.fullName || s.username}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{s.dateOfBirth || '—'}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table></TableContainer>
          )}
        </Card>
      )}

      {view === 'grades' && (
        <Card>
          {detailLoading ? loadingBox : (
            <TableContainer><Table sx={ruledTable}>
              <TableHead><TableRow>
                <TableCell>Học sinh</TableCell>
                <TableCell align="center">Miệng</TableCell>
                <TableCell align="center">15 phút</TableCell>
                <TableCell align="center">1 tiết</TableCell>
                <TableCell align="center">Thi</TableCell>
                <TableCell align="center">Điểm TB</TableCell>
              </TableRow></TableHead>
              <TableBody>
                {grades.length === 0 ? <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: t.muted }}>Chưa có điểm</TableCell></TableRow> :
                  grades.map((g, i) => (
                    <TableRow key={i} hover>
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{g.studentName}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{g.oralScore ?? '—'}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{g.quiz15Score ?? '—'}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{g.midtermScore ?? '—'}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{g.finalScore ?? '—'}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ color: gradeColor(g.averageScore, t), fontWeight: 700 }}>
                        {g.averageScore != null ? g.averageScore.toFixed(2) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table></TableContainer>
          )}
        </Card>
      )}

      {/* Grade Input Dialog */}
      <Dialog open={gradeDialog.open} onClose={() => setGradeDialog({ open: false })} maxWidth="md" fullWidth>
        <DialogTitle>Nhập điểm — lớp {selectedClass?.classroomName}</DialogTitle>
        <DialogContent>
          <TableContainer sx={{ border: `1px solid ${t.border}` }}><Table size="small" sx={ruledTable}>
            <TableHead><TableRow>
              <TableCell>Họ tên</TableCell>
              <TableCell align="center">Miệng</TableCell>
              <TableCell align="center">15 phút</TableCell>
              <TableCell align="center">1 tiết</TableCell>
              <TableCell align="center">Thi</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {gradeInputs.map((g, i) => (
                <TableRow key={g.studentId}>
                  <TableCell sx={{ color: t.ink }}>{g.fullName}</TableCell>
                  {['oralScore', 'quiz15Score', 'midtermScore', 'finalScore'].map((f) => (
                    <TableCell key={f} align="center" sx={{ py: 0.5, px: 1 }}>
                      <TextField size="small" type="number" value={g[f]} onChange={(e) => handleGradeChange(i, f, e.target.value)}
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
          <Button onClick={handleSaveGrades} variant="contained" startIcon={<SaveRounded />} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : 'Lưu điểm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
