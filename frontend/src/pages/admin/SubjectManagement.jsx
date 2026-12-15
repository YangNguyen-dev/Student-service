import { useState, useEffect } from 'react';
import useDebounce from '../../hooks/useDebounce';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  InputAdornment, Tooltip, TablePagination, MenuItem,
} from '@mui/material';
import { SearchRounded, RefreshRounded, AddRounded, EditRounded, DeleteRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import { ROOM_TYPES } from '../../components/featureUtils';
import PageIcon from '@mui/icons-material/MenuBookOutlined';

export default function SubjectManagement() {
  const t = useTokens();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [formDialog, setFormDialog] = useState({ open: false, subject: null, mode: 'create' });
  const [formData, setFormData] = useState({ subjectName: '', requiredRoomType: '' });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, subject: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(25);
  const debouncedSearch = useDebounce(search);

  useEffect(() => { setPage(0); }, [debouncedSearch]);

  const fetchData = async () => {
    setLoading(true); setError('');
    try { setSubjects(await adminService.getAllSubjects()); }
    catch { setError('Không thể tải dữ liệu'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, []);

  const handleSave = async () => {
    if (!formData.subjectName.trim()) return;
    setActionLoading(true);
    try {
      if (formDialog.mode === 'create') await adminService.createSubject({ ...formData, requiredRoomType: formData.requiredRoomType || null });
      else await adminService.updateSubject(formDialog.subject.subjectId, { ...formData, requiredRoomType: formData.requiredRoomType || null });
      setFormDialog({ open: false, subject: null, mode: 'create' }); setFormData({ subjectName: '', requiredRoomType: '' }); fetchData();
    } catch { setError('Lưu thất bại'); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async () => {
    if (!deleteDialog.subject) return;
    setActionLoading(true);
    try { await adminService.deleteSubject(deleteDialog.subject.subjectId); setDeleteDialog({ open: false, subject: null }); fetchData(); }
    catch { setError('Xóa thất bại'); }
    finally { setActionLoading(false); }
  };

  const filtered = subjects.filter((s) => s.subjectName?.toLowerCase().includes(debouncedSearch.toLowerCase()));
  const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Đào tạo"
        title="Môn học"
        subtitle={`${subjects.length} môn học trong chương trình đào tạo.`}
        actions={
          <Button variant="contained" startIcon={<AddRounded />} onClick={() => { setFormDialog({ open: true, subject: null, mode: 'create' }); setFormData({ subjectName: '', requiredRoomType: '' }); }}>
            Thêm môn
          </Button>
        }
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Tìm theo tên môn" value={search} onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" sx={{ color: t.faint }} /></InputAdornment> }}
          sx={{ width: { xs: '100%', sm: 260 } }} />
        <Tooltip title="Làm mới">
          <IconButton onClick={fetchData} size="small" sx={{ color: t.muted }}><RefreshRounded fontSize="small" /></IconButton>
        </Tooltip>
        <Typography variant="body2" sx={{ color: t.faint, ml: 'auto' }}>
          {filtered.length} môn
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        {loading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={28} /></Box> : (
          <>
          <TableContainer><Table>
            <TableHead><TableRow>
              <TableCell sx={{ width: 100 }}>ID</TableCell>
              <TableCell>Tên môn học</TableCell>
              <TableCell>Loại phòng yêu cầu</TableCell>
              <TableCell align="right">Thao tác</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {filtered.length === 0 ? <TableRow><TableCell colSpan={4} sx={{ p: 0 }}><EmptyState title="Không có dữ liệu" /></TableCell></TableRow> :
                paged.map((s) => (
                  <TableRow key={s.subjectId} hover>
                    <TableCell className="tabular" sx={{ color: t.faint }}>{s.subjectId}</TableCell>
                    <TableCell><Typography variant="body2" sx={{ color: t.ink, fontWeight: 600 }}>{s.subjectName}</Typography></TableCell>
                    <TableCell>{s.requiredRoomType ? <Tag tone="info">{ROOM_TYPES[s.requiredRoomType]}</Tag> : <Typography variant="body2" sx={{ color: t.faint }}>Không yêu cầu</Typography>}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Sửa"><IconButton size="small" onClick={() => { setFormDialog({ open: true, subject: s, mode: 'edit' }); setFormData({ subjectName: s.subjectName, requiredRoomType: s.requiredRoomType || '' }); }} sx={{ color: t.muted, mr: 0.5, '&:hover': { color: t.primary } }}><EditRounded fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Xóa"><IconButton size="small" onClick={() => setDeleteDialog({ open: true, subject: s })} sx={{ color: t.muted, '&:hover': { color: t.error } }}><DeleteRounded fontSize="small" /></IconButton></Tooltip>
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
      <Dialog open={formDialog.open} onClose={() => setFormDialog({ open: false, subject: null, mode: 'create' })} maxWidth="xs" fullWidth>
        <DialogTitle>{formDialog.mode === 'create' ? 'Thêm môn mới' : 'Sửa môn'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Tên môn" value={formData.subjectName} onChange={(e) => setFormData({ ...formData, subjectName: e.target.value })} sx={{ mt: 1 }} />
          <TextField select fullWidth label="Loại phòng yêu cầu" value={formData.requiredRoomType || ''} sx={{ mt: 2 }}
            helperText="Xếp phòng khác loại chỉ cảnh báo, không chặn"
            onChange={(e) => setFormData({ ...formData, requiredRoomType: e.target.value })}>
            <MenuItem value="">Không yêu cầu</MenuItem>
            {Object.entries(ROOM_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFormDialog({ open: false, subject: null, mode: 'create' })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSave} variant="contained" disabled={!formData.subjectName.trim() || actionLoading}>{actionLoading ? <CircularProgress size={20} /> : 'Lưu'}</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, subject: null })}>
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent><Typography variant="body2" sx={{ color: t.muted }}>Xóa môn <Box component="strong" sx={{ color: t.ink }}>{deleteDialog.subject?.subjectName}</Box>?</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false, subject: null })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleDelete} variant="contained" color="error" disabled={actionLoading}>{actionLoading ? <CircularProgress size={20} /> : 'Xóa'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
