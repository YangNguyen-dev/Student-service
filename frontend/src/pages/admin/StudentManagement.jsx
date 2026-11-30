import { useState, useEffect, useMemo } from 'react';
import useDebounce from '../../hooks/useDebounce';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Chip, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  InputAdornment, Avatar, Tooltip, Select, MenuItem, FormControl, InputLabel, TablePagination,
  useTheme, ListSubheader,
} from '@mui/material';
import {
  SearchRounded, SchoolRounded, RefreshRounded, LinkRounded, LinkOffRounded,
} from '@mui/icons-material';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

export default function StudentManagement() {
  const [students, setStudents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [assignDialog, setAssignDialog] = useState({ open: false, student: null });
  const [selectedClassId, setSelectedClassId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(25);
  const debouncedSearch = useDebounce(search);

  useEffect(() => { setPage(0); }, [debouncedSearch, selectedYear]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, c, y] = await Promise.all([
        adminService.getAllStudents(),
        adminService.getAllClassrooms(),
        adminService.getAllAcademicYears(),
      ]);
      setStudents(s);
      setClassrooms(c);
      setAcademicYears(y);
    } catch (err) {
      setError('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleAssign = async () => {
    if (!assignDialog.student || !selectedClassId) return;
    setActionLoading(true);
    try {
      await adminService.assignStudentToClass(assignDialog.student.studentId, selectedClassId);
      setAssignDialog({ open: false, student: null });
      setSelectedClassId('');
      fetchData();
    } catch (err) {
      setError('Gán lớp thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveFromClass = async (studentId) => {
    setActionLoading(true);
    try {
      await adminService.removeStudentFromClass(studentId);
      fetchData();
    } catch (err) {
      setError('Xóa khỏi lớp thất bại');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter students by search + year
  const filtered = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        (s.fullName || s.username)?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        s.studentCode?.toLowerCase().includes(debouncedSearch.toLowerCase());
      if (!matchSearch) return false;
      if (!selectedYear) return true;
      // Find classroom this student belongs to, check its year
      if (!s.classId) return false; // Student has no class → skip when year filter active
      const cls = classrooms.find(c => c.classId === s.classId);
      return cls?.academicYearId?.toString() === selectedYear.toString();
    });
  }, [students, debouncedSearch, selectedYear, classrooms]);

  const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  // Format classroom display name with year
  const formatClassName = (classroomName, academicYearName) => {
    if (!classroomName) return null;
    if (!academicYearName) return classroomName;
    return `${classroomName} • ${academicYearName}`;
  };

  // Group classrooms by academic year for the assign dialog dropdown
  const classroomsByYear = useMemo(() => {
    const groups = {};
    classrooms.forEach(c => {
      const yearName = c.academicYearName || 'Chưa gắn năm';
      if (!groups[yearName]) groups[yearName] = [];
      groups[yearName].push(c);
    });
    return groups;
  }, [classrooms]);

  return (
    <Box sx={{
      '@keyframes slideUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'none' } },
      animation: 'slideUp 0.5s ease-out',
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #6C63FF, #9D97FF)', boxShadow: '0 4px 20px rgba(108,99,255,0.3)' }}>
            <SchoolRounded sx={{ fontSize: 28 }} />
          </Avatar>
          <Box>
            <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Quản lý Học sinh</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>{filtered.length} học sinh{selectedYear ? ' (đã lọc)' : ''} • Quản lý và phân lớp</Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <FormControl size="small" sx={{ minWidth: 170 }}>
            <InputLabel>Năm học</InputLabel>
            <Select value={selectedYear} label="Năm học" onChange={(e) => setSelectedYear(e.target.value)}>
              <MenuItem value="">Tất cả năm</MenuItem>
              {academicYears.map(y => (
                <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField size="small" placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded sx={{ color: 'text.secondary' }} /></InputAdornment> }}
            sx={{ width: 240 }}
          />
          <Tooltip title="Làm mới"><IconButton onClick={fetchData} sx={{ color: 'text.secondary' }}><RefreshRounded /></IconButton></Tooltip>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress sx={{ color: '#6C63FF' }} /></Box>
        ) : (
          <>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Mã HS</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Họ và Tên</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Ngày sinh</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>Lớp</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }} align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>Không có dữ liệu</TableCell></TableRow>
                ) : (
                  paged.map((s) => (
                    <TableRow key={s.studentId} hover sx={{ '&:hover': { backgroundColor: 'rgba(0,0,0,0.02)' } }}>
                      <TableCell sx={{ color: 'text.secondary' }}>{s.studentCode || '—'}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 32, height: 32, fontSize: 14, backgroundColor: '#6C63FF22', color: '#6C63FF' }}>
                            {(s.fullName || s.username)?.charAt(0)?.toUpperCase() || 'S'}
                          </Avatar>
                          <Typography sx={{ color: 'text.primary', fontWeight: 500 }}>{s.fullName || s.username}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>{formatDate(s.dateOfBirth)}</TableCell>
                      <TableCell>
                        {s.classroomName ? (
                          <Chip
                            label={formatClassName(s.classroomName, s.academicYearName)}
                            size="small"
                            sx={{ backgroundColor: '#4CAF5018', color: '#4CAF50', border: '1px solid #4CAF5033' }}
                          />
                        ) : (
                          <Chip label="Chưa có lớp" size="small" sx={{ backgroundColor: 'rgba(0,0,0,0.04)', color: 'text.secondary' }} />
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Gán lớp">
                          <IconButton size="small" onClick={() => { setAssignDialog({ open: true, student: s }); setSelectedClassId(''); }}
                            sx={{ color: 'text.secondary', mr: 0.5, '&:hover': { color: '#4CAF50', backgroundColor: 'rgba(76,175,80,0.08)' } }}>
                            <LinkRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {s.classroomName && (
                          <Tooltip title="Xóa khỏi lớp">
                            <IconButton size="small" onClick={() => handleRemoveFromClass(s.studentId)}
                              sx={{ color: 'text.secondary', '&:hover': { color: '#FF5252', backgroundColor: 'rgba(255,82,82,0.08)' } }}>
                              <LinkOffRounded fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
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
            sx={{ color: 'text.secondary', borderTop: '1px solid rgba(0,0,0,0.06)' }}
          />
          </>
        )}
      </Card>

      {/* Assign Class Dialog */}
      <Dialog open={assignDialog.open} onClose={() => setAssignDialog({ open: false, student: null })} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: 'text.primary' }}>Gán học sinh vào lớp</DialogTitle>
        <DialogContent>
          <Typography sx={{ color: 'text.secondary', mb: 2 }}>
            Học sinh: <strong style={{ color: 'text.primary' }}>{assignDialog.student?.fullName || assignDialog.student?.username}</strong>
          </Typography>
          <FormControl fullWidth size="small">
            <InputLabel>Chọn lớp</InputLabel>
            <Select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} label="Chọn lớp">
              {Object.entries(classroomsByYear).map(([yearName, classes]) => [
                <ListSubheader key={`header-${yearName}`} sx={{ fontWeight: 700, color: '#6C63FF', backgroundColor: 'background.paper' }}>
                  📅 {yearName}
                </ListSubheader>,
                ...classes.map((c) => (
                  <MenuItem key={c.classId} value={c.classId} sx={{ pl: 4 }}>
                    {c.classroomName}
                  </MenuItem>
                )),
              ])}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialog({ open: false, student: null })} sx={{ color: 'text.secondary' }}>Hủy</Button>
          <Button onClick={handleAssign} variant="contained" disabled={!selectedClassId || actionLoading}>
            {actionLoading ? <CircularProgress size={20} /> : 'Gán lớp'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

