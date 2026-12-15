import { useCallback, useEffect, useState } from 'react';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, Card, CircularProgress, Alert, Button, TextField, MenuItem,
  Table, TableHead, TableRow, TableCell, TableBody, TableContainer, Snackbar,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Tooltip,
} from '@mui/material';
import { EditRounded, RefreshRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/VerifiedOutlined';

const RATING_OPTIONS = [
  { value: 'TOT', label: 'Tốt', tone: 'success' },
  { value: 'KHA', label: 'Khá', tone: 'primary' },
  { value: 'TB',  label: 'Trung bình', tone: 'warning' },
  { value: 'YEU', label: 'Yếu', tone: 'accent' },
];

const ratingChip = (r) => {
  const found = RATING_OPTIONS.find((o) => o.value === r);
  return found ? <Tag tone={found.tone}>{found.label}</Tag> : <Tag tone="muted">Chưa chấm</Tag>;
};

/**
 * GVCN chấm/sửa hạnh kiểm cho HS lớp chủ nhiệm theo học kỳ.
 */
export default function TeacherConduct() {
  const t = useTokens();
  const [semesters, setSemesters] = useState([]);
  const [semesterId, setSemesterId] = useState('');
  const [students, setStudents] = useState([]);
  const [conducts, setConducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const [dialog, setDialog] = useState({ open: false, student: null, rating: 'TOT', note: '' });

  useEffect(() => {
    (async () => {
      try {
        const [s, cls] = await Promise.all([
          teacherService.getSemesters(),
          teacherService.getMyClassrooms(),
        ]);
        setSemesters(s);
        const current = s.find((x) => x.isCurrent);
        setSemesterId(current?.id || s[0]?.id || '');
        // Tìm lớp chủ nhiệm — classroom có homeroomTeacherId trùng teacher id (profile.id)
        const profile = await teacherService.getProfile();
        const homeroom = cls.find((c) => c.homeroomTeacherId && c.homeroomTeacherId === profile.id);
        if (!homeroom) {
          setError('Bạn không phải là giáo viên chủ nhiệm của lớp nào');
          setLoading(false);
          return;
        }
        // Lấy danh sách HS của lớp chủ nhiệm
        const stuList = await teacherService.getStudentsByClass(homeroom.classId);
        setStudents(stuList);
      } catch (e) {
        setError(e.response?.data?.message || 'Không tải được dữ liệu');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const fetchConducts = useCallback(async (sid = semesterId) => {
    if (!sid) return;
    try {
      const data = await teacherService.listHomeroomConduct(sid);
      setConducts(data);
    } catch { /* ignore */ }
  }, [semesterId]);

  useEffect(() => { fetchConducts(); }, [fetchConducts]);

  const findConduct = (studentId) =>
    conducts.find((c) => c.studentId === studentId);

  const openEdit = (student) => {
    const existing = findConduct(student.studentId);
    setDialog({
      open: true,
      student,
      rating: existing?.rating || 'TOT',
      note: existing?.note || '',
    });
  };

  const save = async () => {
    try {
      await teacherService.setConduct({
        studentId: dialog.student.studentId,
        semesterId,
        rating: dialog.rating,
        note: dialog.note,
      });
      setSnackbar(`Đã lưu hạnh kiểm cho ${dialog.student.fullName || dialog.student.username}`);
      setDialog({ open: false, student: null, rating: 'TOT', note: '' });
      fetchConducts();
    } catch (e) {
      setError(e.response?.data?.message || 'Lưu thất bại');
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={32} /></Box>;

  const currentSem = semesters.find((s) => s.id === semesterId);
  const ratedCount = students.filter((stu) => findConduct(stu.studentId)).length;

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Giáo viên · Hạnh kiểm"
        title="Hạnh kiểm lớp chủ nhiệm"
        subtitle={`GVCN chấm hạnh kiểm cho học sinh theo từng học kỳ${currentSem ? ` · ${currentSem.name} — ${currentSem.academicYearName}` : ''}`}
        actions={<>
          <TextField select size="small" label="Học kỳ" value={semesterId}
            onChange={(e) => setSemesterId(e.target.value)} sx={{ minWidth: 220 }}>
            {semesters.map((s) => (
              <MenuItem key={s.id} value={s.id}>{s.name} — {s.academicYearName}</MenuItem>
            ))}
          </TextField>
          <Tooltip title="Làm mới"><IconButton onClick={() => fetchConducts()} sx={{ color: t.muted }}><RefreshRounded /></IconButton></Tooltip>
        </>}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {students.length > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}>
          <Typography variant="body2" sx={{ color: t.muted }}>
            Đã chấm <Box component="span" className="tabular" sx={{ color: t.ink, fontWeight: 600 }}>{ratedCount}/{students.length}</Box> học sinh
          </Typography>
          {RATING_OPTIONS.map((o) => (
            <Box key={o.value} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
              <Tag tone={o.tone}>{o.label}</Tag>
              <Typography component="span" variant="body2" className="tabular" sx={{ color: t.ink }}>
                {conducts.filter((c) => c.rating === o.value && students.some((s) => s.studentId === c.studentId)).length}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      <Card>
        <TableContainer>
          <Table size="small" sx={{
            '& .MuiTableCell-root': { borderRight: `1px solid ${t.border}` },
            '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
          }}>
            <TableHead>
              <TableRow>
                <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
                <TableCell>Mã HS</TableCell>
                <TableCell>Họ tên</TableCell>
                <TableCell align="center">Hạnh kiểm</TableCell>
                <TableCell>Ghi chú</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {students.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: t.muted }}>Lớp chưa có HS</TableCell></TableRow>
              ) : students.map((stu, idx) => {
                const c = findConduct(stu.studentId);
                return (
                  <TableRow key={stu.studentId} hover>
                    <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{idx + 1}</TableCell>
                    <TableCell className="tabular" sx={{ color: t.muted }}>{stu.studentCode}</TableCell>
                    <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{stu.fullName || stu.username}</TableCell>
                    <TableCell align="center">{ratingChip(c?.rating)}</TableCell>
                    <TableCell sx={{ color: t.muted, fontSize: '0.85rem' }}>{c?.note || '—'}</TableCell>
                    <TableCell align="right">
                      <Button size="small" startIcon={<EditRounded />} onClick={() => openEdit(stu)}>
                        {c ? 'Sửa' : 'Chấm'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={dialog.open} onClose={() => setDialog({ ...dialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>
          Hạnh kiểm — {dialog.student?.fullName || dialog.student?.username}
        </DialogTitle>
        <DialogContent>
          <TextField select fullWidth label="Xếp loại" value={dialog.rating}
            onChange={(e) => setDialog({ ...dialog, rating: e.target.value })} sx={{ mt: 1, mb: 2 }}>
            {RATING_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
            ))}
          </TextField>
          <TextField fullWidth multiline rows={3} label="Ghi chú"
            value={dialog.note} onChange={(e) => setDialog({ ...dialog, note: e.target.value })} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog({ ...dialog, open: false })}>Hủy</Button>
          <Button variant="contained" onClick={save}>Lưu</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackbar} autoHideDuration={3000} onClose={() => setSnackbar('')}
        message={snackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </Box>
  );
}
