import { useState, useEffect, useMemo } from 'react';
<<<<<<< HEAD
=======
import { useNavigate } from 'react-router-dom';
>>>>>>> code/unittest
import useDebounce from '../../hooks/useDebounce';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, CircularProgress, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  InputAdornment, Avatar, Tooltip, Select, MenuItem, FormControl, InputLabel, TablePagination,
<<<<<<< HEAD
  useTheme, ListSubheader,
=======
  ListSubheader,
>>>>>>> code/unittest
} from '@mui/material';
import {
  SearchRounded, RefreshRounded, LinkRounded, LinkOffRounded, AssignmentIndRounded,
} from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/SchoolOutlined';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

export default function StudentManagement() {
  const t = useTokens();
  const navigate = useNavigate();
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
<<<<<<< HEAD
    } catch (err) {
=======
    } catch {
>>>>>>> code/unittest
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
    } catch {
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
    } catch {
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

<<<<<<< HEAD
  // Format classroom display name with year
  const formatClassName = (classroomName, academicYearName) => {
    if (!classroomName) return null;
    if (!academicYearName) return classroomName;
    return `${classroomName} • ${academicYearName}`;
  };

=======
>>>>>>> code/unittest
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
<<<<<<< HEAD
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
=======
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Nhân sự"
        title="Học sinh"
        subtitle={`${filtered.length} học sinh${selectedYear ? ' (đã lọc theo năm học)' : ''} — tra cứu hồ sơ và phân lớp.`}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Tìm theo họ tên hoặc mã HS" value={search} onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" sx={{ color: t.faint }} /></InputAdornment> }}
          sx={{ width: { xs: '100%', sm: 300 } }}
        />
        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel>Năm học</InputLabel>
          <Select value={selectedYear} label="Năm học" onChange={(e) => setSelectedYear(e.target.value)}>
            <MenuItem value="">Tất cả năm</MenuItem>
            {academicYears.map(y => (
              <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <Tooltip title="Làm mới">
          <IconButton onClick={fetchData} size="small" sx={{ color: t.muted }}><RefreshRounded fontSize="small" /></IconButton>
        </Tooltip>
>>>>>>> code/unittest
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
                  <TableCell>Mã HS</TableCell>
                  <TableCell>Họ và tên</TableCell>
                  <TableCell>Ngày sinh</TableCell>
                  <TableCell>Lớp</TableCell>
                  <TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={5} sx={{ p: 0 }}><EmptyState title="Không có dữ liệu" /></TableCell></TableRow>
                ) : (
                  paged.map((s) => (
                    <TableRow key={s.studentId} hover>
                      <TableCell className="tabular" sx={{ color: t.muted }}>{s.studentCode || '—'}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 30, height: 30, fontSize: 13, fontWeight: 600, backgroundColor: t.primarySoft, color: t.primary }}>
                            {(s.fullName || s.username)?.charAt(0)?.toUpperCase() || 'S'}
                          </Avatar>
                          <Typography variant="body2" sx={{ color: t.ink, fontWeight: 500 }}>{s.fullName || s.username}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell className="tabular" sx={{ color: t.muted }}>{formatDate(s.dateOfBirth)}</TableCell>
                      <TableCell>
                        {s.classroomName ? (
<<<<<<< HEAD
                          <Chip
                            label={formatClassName(s.classroomName, s.academicYearName)}
                            size="small"
                            sx={{ backgroundColor: '#4CAF5018', color: '#4CAF50', border: '1px solid #4CAF5033' }}
                          />
=======
                          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
                            <Typography variant="body2" sx={{ color: t.ink, fontWeight: 600 }}>{s.classroomName}</Typography>
                            {s.academicYearName && (
                              <Typography variant="caption" sx={{ color: t.faint }}>{s.academicYearName}</Typography>
                            )}
                          </Box>
>>>>>>> code/unittest
                        ) : (
                          <Tag tone="muted">Chưa có lớp</Tag>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="Hồ sơ học sinh">
                          <IconButton size="small" onClick={() => navigate(`/admin/students/${s.studentId}/profile`)}
                            sx={{ color: t.muted, mr: 0.5, '&:hover': { color: t.primary } }}>
                            <AssignmentIndRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Gán lớp">
                          <IconButton size="small" onClick={() => { setAssignDialog({ open: true, student: s }); setSelectedClassId(''); }}
                            sx={{ color: t.muted, mr: 0.5, '&:hover': { color: t.primary } }}>
                            <LinkRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {s.classroomName && (
                          <Tooltip title="Xóa khỏi lớp">
                            <IconButton size="small" onClick={() => handleRemoveFromClass(s.studentId)}
                              sx={{ color: t.muted, '&:hover': { color: t.error } }}>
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
          />
          </>
        )}
      </Card>

      {/* Assign Class Dialog */}
      <Dialog open={assignDialog.open} onClose={() => setAssignDialog({ open: false, student: null })} maxWidth="xs" fullWidth>
        <DialogTitle>Gán học sinh vào lớp</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: t.muted, mb: 2 }}>
            Học sinh: <Box component="strong" sx={{ color: t.ink }}>{assignDialog.student?.fullName || assignDialog.student?.username}</Box>
          </Typography>
          <FormControl fullWidth size="small">
            <InputLabel>Chọn lớp</InputLabel>
            <Select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} label="Chọn lớp">
              {Object.entries(classroomsByYear).map(([yearName, classes]) => [
<<<<<<< HEAD
                <ListSubheader key={`header-${yearName}`} sx={{ fontWeight: 700, color: '#6C63FF', backgroundColor: 'background.paper' }}>
                  📅 {yearName}
=======
                <ListSubheader key={`header-${yearName}`} sx={{ fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: t.muted, backgroundColor: t.paper, lineHeight: '32px' }}>
                  {yearName}
>>>>>>> code/unittest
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
          <Button onClick={() => setAssignDialog({ open: false, student: null })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleAssign} variant="contained" disabled={!selectedClassId || actionLoading}>
            {actionLoading ? <CircularProgress size={20} /> : 'Gán lớp'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
