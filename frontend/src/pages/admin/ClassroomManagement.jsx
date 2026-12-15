import { useState, useEffect, useCallback } from 'react';
import useDebounce from '../../hooks/useDebounce';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  InputAdornment, Tooltip, Select, MenuItem, FormControl, InputLabel, TablePagination,
} from '@mui/material';
import {
  SearchRounded, RefreshRounded, AddRounded, EditRounded,
  DeleteRounded, PersonRounded,
} from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/ClassOutlined';

export default function ClassroomManagement() {
  const t = useTokens();
  const [classrooms, setClassrooms] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [formDialog, setFormDialog] = useState({ open: false, classroom: null, mode: 'create' });
  const [formData, setFormData] = useState({ classroomName: '', maxStudents: '', academicYearId: '' });
  const [homeroomDialog, setHomeroomDialog] = useState({ open: false, classroom: null });
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [deleteDialog, setDeleteDialog] = useState({ open: false, classroom: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(25);
  const debouncedSearch = useDebounce(search);

  useEffect(() => { setPage(0); }, [debouncedSearch]);

  const fetchData = useCallback(async (selectedYear = '') => {
    setLoading(true); setError('');
    try {
      const [tList, years] = await Promise.all([adminService.getAllTeachers(), adminService.getAllAcademicYears()]);
      setTeachers(tList);
      setAcademicYears(years);

      // Nếu chưa chọn năm, auto-chọn năm đầu tiên
      let yearId = selectedYear;
      if (!yearId && years.length > 0) {
        yearId = years[0].id;
        setSelectedYearId(yearId);
      }

      // Fetch classrooms theo năm hoặc tất cả
      const c = yearId ? await adminService.getClassroomsByYear(yearId) : await adminService.getAllClassrooms();
      setClassrooms(c);
    } catch { setError('Không thể tải dữ liệu'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { fetchData(); }, [fetchData]);

  // Khi đổi năm học filter
  const handleYearChange = async (yearId) => {
    setSelectedYearId(yearId);
    setPage(0);
    setLoading(true);
    try {
      const c = yearId ? await adminService.getClassroomsByYear(yearId) : await adminService.getAllClassrooms();
      setClassrooms(c);
    } catch { setError('Không thể tải dữ liệu'); }
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    if (!formData.classroomName.trim()) return;
    setActionLoading(true);
    try {
      const payload = {
        classroomName: formData.classroomName,
        maxStudents: formData.maxStudents === '' ? null : parseInt(formData.maxStudents),
        academicYearId: formData.academicYearId || null,
      };
      if (formDialog.mode === 'create') await adminService.createClassroom(payload);
      else await adminService.updateClassroom(formDialog.classroom.classId, payload);
      setFormDialog({ open: false, classroom: null, mode: 'create' });
      setFormData({ classroomName: '', maxStudents: '', academicYearId: '' });
      fetchData(selectedYearId);
    } catch { setError('Lưu lớp thất bại'); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async () => {
    if (!deleteDialog.classroom) return;
    setActionLoading(true);
    try { await adminService.deleteClassroom(deleteDialog.classroom.classId); setDeleteDialog({ open: false, classroom: null }); fetchData(selectedYearId); }
    catch { setError('Xóa lớp thất bại'); }
    finally { setActionLoading(false); }
  };

  const handleSetHomeroom = async () => {
    if (!homeroomDialog.classroom || !selectedTeacherId) return;
    setActionLoading(true);
    try { await adminService.setHomeroomTeacher(homeroomDialog.classroom.classId, selectedTeacherId); setHomeroomDialog({ open: false, classroom: null }); setSelectedTeacherId(''); fetchData(selectedYearId); }
    catch { setError('Gán GVCN thất bại'); }
    finally { setActionLoading(false); }
  };

  const openCreateDialog = () => {
    setFormDialog({ open: true, classroom: null, mode: 'create' });
    setFormData({ classroomName: '', maxStudents: '', academicYearId: selectedYearId || '' });
  };

  const openEditDialog = (c) => {
    setFormDialog({ open: true, classroom: c, mode: 'edit' });
    setFormData({ classroomName: c.classroomName, maxStudents: c.maxStudents ?? '', academicYearId: c.academicYearId || '' });
  };

  const filtered = classrooms.filter((c) => c.classroomName?.toLowerCase().includes(debouncedSearch.toLowerCase()));
  const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Đào tạo"
        title="Lớp học"
        subtitle={`${classrooms.length} lớp học — tạo lớp theo năm học, phân công GVCN và theo dõi sĩ số.`}
        actions={<Button variant="contained" startIcon={<AddRounded />} onClick={openCreateDialog}>Thêm lớp</Button>}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Tìm theo tên lớp" value={search} onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" sx={{ color: t.faint }} /></InputAdornment> }}
          sx={{ width: { xs: '100%', sm: 260 } }} />
        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel>Năm học</InputLabel>
          <Select value={selectedYearId} onChange={(e) => handleYearChange(e.target.value)} label="Năm học">
            <MenuItem value="">Tất cả</MenuItem>
            {academicYears.map((y) => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
          </Select>
        </FormControl>
        <Tooltip title="Làm mới">
          <IconButton onClick={() => fetchData(selectedYearId)} size="small" sx={{ color: t.muted }}><RefreshRounded fontSize="small" /></IconButton>
        </Tooltip>
        <Typography variant="body2" sx={{ color: t.faint, ml: 'auto' }}>
          {filtered.length} lớp
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={28} /></Box> : (
          <>
          <TableContainer><Table>
            <TableHead><TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Tên lớp</TableCell>
              <TableCell>Năm học</TableCell>
              <TableCell>GVCN</TableCell>
              <TableCell align="center">Sĩ số</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {filtered.length === 0 ? <TableRow><TableCell colSpan={6} sx={{ p: 0 }}><EmptyState title="Không có dữ liệu" /></TableCell></TableRow> :
                paged.map((c) => (
                  <TableRow key={c.classId} hover>
                    <TableCell className="tabular" sx={{ color: t.faint }}>{c.classId}</TableCell>
                    <TableCell><Typography variant="body2" sx={{ color: t.ink, fontWeight: 600 }}>{c.classroomName}</Typography></TableCell>
                    <TableCell sx={{ color: t.muted }}>{c.academicYearName || '—'}</TableCell>
                    <TableCell>
                      {c.homeroomTeacher
                        ? <Typography variant="body2" sx={{ color: t.ink }}>{c.homeroomTeacher}</Typography>
                        : <Tag tone="muted">Chưa có</Tag>}
                    </TableCell>
                    <TableCell align="center" className="tabular" sx={{ color: t.ink }}>
                      {c.studentCount ?? 0}
                      {c.maxStudents ? <Box component="span" sx={{ color: t.faint }}>{` / ${c.maxStudents}`}</Box> : ''}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Gán GVCN"><IconButton size="small" onClick={() => { setHomeroomDialog({ open: true, classroom: c }); setSelectedTeacherId(''); }} sx={{ color: t.muted, mr: 0.5, '&:hover': { color: t.primary } }}><PersonRounded fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Sửa"><IconButton size="small" onClick={() => openEditDialog(c)} sx={{ color: t.muted, mr: 0.5, '&:hover': { color: t.primary } }}><EditRounded fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Xóa"><IconButton size="small" onClick={() => setDeleteDialog({ open: true, classroom: c })} sx={{ color: t.muted, '&:hover': { color: t.error } }}><DeleteRounded fontSize="small" /></IconButton></Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table></TableContainer>
          <TablePagination
            component="div" count={filtered.length} page={page}
            onPageChange={(e, p) => { setPage(p); document.getElementById('main-scroll-container')?.scrollTo({ top: 0, behavior: 'smooth' }); }} rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[25]} labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
          />
          </>
        )}
      </Card>

      {/* Dialog tạo/sửa lớp */}
      <Dialog open={formDialog.open} onClose={() => setFormDialog({ open: false, classroom: null, mode: 'create' })} maxWidth="xs" fullWidth>
        <DialogTitle>{formDialog.mode === 'create' ? 'Thêm lớp mới' : 'Sửa lớp'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Tên lớp" value={formData.classroomName} onChange={(e) => setFormData({ ...formData, classroomName: e.target.value })} sx={{ mt: 1 }} />
          <TextField fullWidth label="Sĩ số tối đa" type="number" value={formData.maxStudents} onChange={(e) => setFormData({ ...formData, maxStudents: e.target.value === '' ? '' : parseInt(e.target.value) })} sx={{ mt: 2 }} inputProps={{ min: 1 }} />
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Năm học *</InputLabel>
            <Select value={formData.academicYearId} onChange={(e) => setFormData({ ...formData, academicYearId: e.target.value })} label="Năm học *">
              {academicYears.map((y) => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFormDialog({ open: false, classroom: null, mode: 'create' })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSave} variant="contained" disabled={!formData.classroomName.trim() || !formData.academicYearId || actionLoading}>{actionLoading ? <CircularProgress size={20} /> : 'Lưu'}</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog gán GVCN */}
      <Dialog open={homeroomDialog.open} onClose={() => setHomeroomDialog({ open: false, classroom: null })} maxWidth="xs" fullWidth>
        <DialogTitle>Gán GVCN</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: t.muted, mb: 2 }}>Lớp: <Box component="strong" sx={{ color: t.ink }}>{homeroomDialog.classroom?.classroomName}</Box>{homeroomDialog.classroom?.academicYearName ? ` (${homeroomDialog.classroom.academicYearName})` : ''}</Typography>
          <FormControl fullWidth size="small"><InputLabel>Chọn GV</InputLabel>
            <Select value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)} label="Chọn GV">
              {teachers.map((tc) => <MenuItem key={tc.id} value={tc.id}>{tc.fullName || tc.username}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHomeroomDialog({ open: false, classroom: null })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSetHomeroom} variant="contained" disabled={!selectedTeacherId || actionLoading}>{actionLoading ? <CircularProgress size={20} /> : 'Gán'}</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog xác nhận xóa */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, classroom: null })}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent><Typography variant="body2" sx={{ color: t.muted }}>Xóa lớp <Box component="strong" sx={{ color: t.ink }}>{deleteDialog.classroom?.classroomName}</Box>{deleteDialog.classroom?.academicYearName ? ` (${deleteDialog.classroom.academicYearName})` : ''}?</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, classroom: null })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleDelete} variant="contained" color="error" disabled={actionLoading}>{actionLoading ? <CircularProgress size={20} /> : 'Xóa'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
