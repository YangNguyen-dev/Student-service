import { useState, useEffect } from 'react';
import useDebounce from '../../hooks/useDebounce';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  InputAdornment, Avatar, Tooltip, Select, MenuItem, FormControl, InputLabel, TablePagination,
} from '@mui/material';
import { SearchRounded, RefreshRounded, LinkRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/CoPresentOutlined';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

export default function TeacherManagement() {
  const t = useTokens();
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [assignDialog, setAssignDialog] = useState({ open: false, teacher: null });
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(25);
  const debouncedSearch = useDebounce(search);

  useEffect(() => { setPage(0); }, [debouncedSearch]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [tList, sList] = await Promise.all([adminService.getAllTeachers(), adminService.getAllSubjects()]);
      setTeachers(tList);
      setSubjects(sList);
    } catch {
      setError('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleAssign = async () => {
    if (!assignDialog.teacher || !selectedSubjectId) return;
    setActionLoading(true);
    try {
      await adminService.assignTeacherToSubject(assignDialog.teacher.id, selectedSubjectId);
      setAssignDialog({ open: false, teacher: null });
      setSelectedSubjectId('');
      fetchData();
    } catch {
      setError('Gán môn học thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = teachers.filter(
    (tc) =>
      (tc.fullName || tc.username)?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      tc.teacherCode?.toLowerCase().includes(debouncedSearch.toLowerCase())
  );
  const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Nhân sự"
        title="Giáo viên"
        subtitle={`${teachers.length} giáo viên — tra cứu hồ sơ và phân công môn dạy.`}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Tìm theo họ tên hoặc mã GV" value={search} onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" sx={{ color: t.faint }} /></InputAdornment> }}
          sx={{ width: { xs: '100%', sm: 300 } }}
        />
        <Tooltip title="Làm mới">
          <IconButton onClick={fetchData} size="small" sx={{ color: t.muted }}><RefreshRounded fontSize="small" /></IconButton>
        </Tooltip>
        <Typography variant="body2" sx={{ color: t.faint, ml: 'auto' }}>
          {filtered.length} kết quả
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={28} /></Box>
        ) : (
          <>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Mã GV</TableCell>
                  <TableCell>Họ và tên</TableCell>
                  <TableCell>Ngày sinh</TableCell>
                  <TableCell>Môn dạy</TableCell>
                  <TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={5} sx={{ p: 0 }}><EmptyState title="Không có dữ liệu" /></TableCell></TableRow>
                ) : (
                  paged.map((tc) => (
                    <TableRow key={tc.id} hover>
                      <TableCell className="tabular" sx={{ color: t.muted }}>{tc.teacherCode || '—'}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 30, height: 30, fontSize: 13, fontWeight: 600, backgroundColor: t.primarySoft, color: t.primary }}>
                            {(tc.fullName || tc.username)?.charAt(0)?.toUpperCase() || 'T'}
                          </Avatar>
                          <Typography variant="body2" sx={{ color: t.ink, fontWeight: 500 }}>{tc.fullName || tc.username}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell className="tabular" sx={{ color: t.muted }}>{formatDate(tc.dateOfBirth)}</TableCell>
                      <TableCell>
                        {tc.subject?.subjectName ? (
                          <Tag tone="primary">{tc.subject.subjectName}</Tag>
                        ) : (
                          <Tag tone="muted">Chưa phân công</Tag>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Gán môn dạy">
                          <IconButton size="small" onClick={() => { setAssignDialog({ open: true, teacher: tc }); setSelectedSubjectId(''); }}
                            sx={{ color: t.muted, '&:hover': { color: t.primary } }}>
                            <LinkRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div" count={filtered.length} page={page}
            onPageChange={(e, p) => { setPage(p); document.getElementById('main-scroll-container')?.scrollTo({ top: 0, behavior: 'smooth' }); }} rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[25]} labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
          />
          </>
        )}
      </Card>

      {/* Assign Subject Dialog */}
      <Dialog open={assignDialog.open} onClose={() => setAssignDialog({ open: false, teacher: null })} maxWidth="xs" fullWidth>
        <DialogTitle>Gán môn dạy cho giáo viên</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: t.muted, mb: 2 }}>
            Giáo viên: <Box component="strong" sx={{ color: t.ink }}>{assignDialog.teacher?.fullName || assignDialog.teacher?.username}</Box>
          </Typography>
          <FormControl fullWidth size="small">
            <InputLabel>Chọn môn</InputLabel>
            <Select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} label="Chọn môn">
              {subjects.map((s) => (
                <MenuItem key={s.subjectId} value={s.subjectId}>{s.subjectName}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialog({ open: false, teacher: null })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleAssign} variant="contained" disabled={!selectedSubjectId || actionLoading}>
            {actionLoading ? <CircularProgress size={20} /> : 'Gán môn'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
