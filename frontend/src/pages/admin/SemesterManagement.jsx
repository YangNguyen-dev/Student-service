import { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Tooltip, Collapse,
} from '@mui/material';
import {
  AddRounded, DeleteRounded, EditRounded, SaveRounded,
  CheckCircleOutlineRounded, KeyboardArrowDownRounded,
} from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/DateRangeOutlined';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = String(d).split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

export default function SemesterManagement() {
  const t = useTokens();
  const [academicYears, setAcademicYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Year dialog
  const [yearDialog, setYearDialog] = useState({ open: false, mode: 'add', data: null });
  const [yearForm, setYearForm] = useState({ name: '', startDate: '', endDate: '' });

  // Semester dialog
  const [semDialog, setSemDialog] = useState({ open: false, mode: 'add', yearId: null, data: null });
  const [semForm, setSemForm] = useState({ name: '', startDate: '', endDate: '', gradeLockDate: '', academicYearId: '' });

  const [saving, setSaving] = useState(false);
  const [expandedYear, setExpandedYear] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const data = await adminService.getAllAcademicYears();
      setAcademicYears(data);
      // Auto-expand first year
      if (data.length > 0) setExpandedYear((current) => current === null ? data[0].id : current);
    } catch { setError('Không thể tải dữ liệu'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // === Year CRUD ===
  const openAddYear = () => {
    setYearForm({ name: '', startDate: '', endDate: '' });
    setYearDialog({ open: true, mode: 'add', data: null });
  };
  const openEditYear = (y) => {
    setYearForm({ name: y.name, startDate: y.startDate || '', endDate: y.endDate || '' });
    setYearDialog({ open: true, mode: 'edit', data: y });
  };
  const handleSaveYear = async () => {
    setSaving(true); setError('');
    try {
      if (yearDialog.mode === 'add') {
        await adminService.createAcademicYear(yearForm);
        setSuccess('Thêm năm học thành công!');
      } else {
        await adminService.updateAcademicYear(yearDialog.data.id, yearForm);
        setSuccess('Cập nhật thành công!');
      }
      setYearDialog({ open: false, mode: 'add', data: null });
      setTimeout(() => setSuccess(''), 3000);
      await loadData();
    } catch (e) { setError(e.response?.data?.message || 'Lưu thất bại'); }
    finally { setSaving(false); }
  };
  const handleDeleteYear = async (id) => {
    try {
      await adminService.deleteAcademicYear(id);
      setSuccess('Xóa năm học thành công!');
      setTimeout(() => setSuccess(''), 3000);
      await loadData();
    } catch (e) { setError(e.response?.data?.message || 'Xóa thất bại'); }
  };

  // === Semester CRUD ===
  const openAddSem = (yearId) => {
    setSemForm({ name: '', startDate: '', endDate: '', gradeLockDate: '', academicYearId: yearId });
    setSemDialog({ open: true, mode: 'add', yearId, data: null });
  };
  const openEditSem = (sem) => {
    setSemForm({
      name: sem.name, startDate: sem.startDate || '', endDate: sem.endDate || '',
      gradeLockDate: sem.gradeLockDate || '',
      academicYearId: sem.academicYearId,
    });
    setSemDialog({ open: true, mode: 'edit', yearId: sem.academicYearId, data: sem });
  };
  const handleSaveSem = async () => {
    setSaving(true); setError('');
    try {
      if (semDialog.mode === 'add') {
        await adminService.createSemester(semForm);
        setSuccess('Thêm học kỳ thành công!');
      } else {
        await adminService.updateSemester(semDialog.data.id, semForm);
        setSuccess('Cập nhật thành công!');
      }
      setSemDialog({ open: false, mode: 'add', yearId: null, data: null });
      setTimeout(() => setSuccess(''), 3000);
      await loadData();
    } catch (e) { setError(e.response?.data?.message || 'Lưu thất bại'); }
    finally { setSaving(false); }
  };
  const handleDeleteSem = async (id) => {
    try {
      await adminService.deleteSemester(id);
      setSuccess('Xóa học kỳ thành công!');
      setTimeout(() => setSuccess(''), 3000);
      await loadData();
    } catch (e) { setError(e.response?.data?.message || 'Xóa thất bại'); }
  };
  const handleSetCurrent = async (id) => {
    try {
      await adminService.setCurrentSemester(id);
      setSuccess('Đã kích hoạt học kỳ!');
      setTimeout(() => setSuccess(''), 3000);
      await loadData();
    } catch (e) { setError(e.response?.data?.message || 'Kích hoạt thất bại'); }
  };

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}>
      <CircularProgress size={28} />
    </Box>
  );

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Thời gian"
        title="Năm học & Học kỳ"
        subtitle="Khai báo năm học, các học kỳ trong năm, học kỳ hiện tại và ngày khóa sổ điểm."
        actions={<Button variant="contained" startIcon={<AddRounded />} onClick={openAddYear}>Thêm năm học</Button>}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {academicYears.length === 0 ? (
        <Card>
          <EmptyState title="Chưa có năm học nào" hint="Bắt đầu bằng cách thêm năm học đầu tiên." />
          <Box sx={{ display: 'flex', justifyContent: 'center', pb: 5, mt: -2 }}>
            <Button variant="outlined" startIcon={<AddRounded />} onClick={openAddYear}>
              Thêm năm học
            </Button>
          </Box>
        </Card>
      ) : (
        <Card>
          {academicYears.map((year, idx) => {
            const isExpanded = expandedYear === year.id;
            const currentSem = year.semesters?.find(s => s.isCurrent);
            return (
              <Box key={year.id} sx={{ borderTop: idx === 0 ? 0 : `1px solid ${t.border}` }}>
                {/* Year header */}
                <Box
                  onClick={() => setExpandedYear(isExpanded ? null : year.id)}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 1.75, cursor: 'pointer',
                    '&:hover': { backgroundColor: t.subtle },
                  }}
                >
                  <KeyboardArrowDownRounded sx={{
                    color: t.muted, fontSize: 20, transition: 'transform 0.2s',
                    transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)',
                  }} />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.1rem', lineHeight: 1.3 }}>
                      {year.name}
                    </Typography>
                    <Typography variant="caption" className="tabular" sx={{ color: t.muted }}>
                      {year.startDate && year.endDate ? `${formatDate(year.startDate)} – ${formatDate(year.endDate)}` : 'Chưa đặt ngày'}
                      {' · '}{year.semesters?.length || 0} học kỳ
                    </Typography>
                  </Box>
                  {currentSem && <Tag tone="success">Hiện tại: {currentSem.name}</Tag>}
                  <Box sx={{ display: 'flex', gap: 0.25 }}>
                    <Tooltip title="Sửa"><IconButton size="small" onClick={(e) => { e.stopPropagation(); openEditYear(year); }} sx={{ color: t.muted, '&:hover': { color: t.primary } }}><EditRounded fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Xóa"><IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDeleteYear(year.id); }} sx={{ color: t.muted, '&:hover': { color: t.error } }}><DeleteRounded fontSize="small" /></IconButton></Tooltip>
                  </Box>
                </Box>

                {/* Semesters collapse */}
                <Collapse in={isExpanded}>
                  <Box sx={{ borderTop: `1px solid ${t.border}` }}>
                    {(!year.semesters || year.semesters.length === 0) ? (
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: 2.5, py: 2, pl: 7 }}>
                        <Typography variant="body2" sx={{ color: t.faint }}>Chưa có học kỳ — nhấn "Thêm học kỳ" để tạo.</Typography>
                        <Button size="small" startIcon={<AddRounded />} onClick={() => openAddSem(year.id)}>Thêm học kỳ</Button>
                      </Box>
                    ) : (
                      <>
                        <TableContainer>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell sx={{ pl: 7 }}>Học kỳ</TableCell>
                                <TableCell>Bắt đầu</TableCell>
                                <TableCell>Kết thúc</TableCell>
                                <TableCell>Khóa sổ điểm</TableCell>
                                <TableCell>Trạng thái</TableCell>
                                <TableCell align="right">Thao tác</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {year.semesters.map((sem) => (
                                <TableRow key={sem.id} hover>
                                  <TableCell sx={{ pl: 7 }}>
                                    <Typography variant="body2" sx={{ fontWeight: 600, color: t.ink }}>{sem.name}</Typography>
                                  </TableCell>
                                  <TableCell className="tabular" sx={{ color: t.muted }}>{formatDate(sem.startDate)}</TableCell>
                                  <TableCell className="tabular" sx={{ color: t.muted }}>{formatDate(sem.endDate)}</TableCell>
                                  <TableCell>
                                    {sem.isGradeLocked ? (
                                      <Tag tone="error">Đã khóa sổ{sem.gradeLockDate ? ` · ${formatDate(sem.gradeLockDate)}` : ''}</Tag>
                                    ) : sem.gradeLockDate ? (
                                      <Tag tone="warning">Khóa từ {formatDate(sem.gradeLockDate)}</Tag>
                                    ) : (
                                      <Typography variant="body2" sx={{ color: t.faint }}>Không khóa</Typography>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {sem.isCurrent
                                      ? <Tag tone="success">Hiện tại</Tag>
                                      : <Tag tone="muted">Không hoạt động</Tag>}
                                  </TableCell>
                                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                    {!sem.isCurrent && (
                                      <Tooltip title="Kích hoạt học kỳ này">
                                        <IconButton size="small" onClick={() => handleSetCurrent(sem.id)} sx={{ color: t.muted, '&:hover': { color: t.success } }}>
                                          <CheckCircleOutlineRounded fontSize="small" />
                                        </IconButton>
                                      </Tooltip>
                                    )}
                                    <Tooltip title="Sửa">
                                      <IconButton size="small" onClick={() => openEditSem(sem)} sx={{ color: t.muted, '&:hover': { color: t.primary } }}>
                                        <EditRounded fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Xóa">
                                      <IconButton size="small" onClick={() => handleDeleteSem(sem.id)} sx={{ color: t.muted, '&:hover': { color: t.error } }}>
                                        <DeleteRounded fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                        <Box sx={{ px: 2.5, py: 1, pl: 6, borderTop: `1px solid ${t.border}` }}>
                          <Button size="small" startIcon={<AddRounded />} onClick={() => openAddSem(year.id)}>
                            Thêm học kỳ
                          </Button>
                        </Box>
                      </>
                    )}
                  </Box>
                </Collapse>
              </Box>
            );
          })}
        </Card>
      )}

      {/* Year Dialog */}
      <Dialog open={yearDialog.open} onClose={() => setYearDialog({ ...yearDialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>{yearDialog.mode === 'add' ? 'Thêm năm học' : 'Sửa năm học'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Tên năm học" placeholder="VD: 2025-2026" value={yearForm.name}
            onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })} fullWidth />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Ngày bắt đầu" type="date" value={yearForm.startDate}
              onChange={(e) => setYearForm({ ...yearForm, startDate: e.target.value })}
              InputLabelProps={{ shrink: true }} fullWidth />
            <TextField label="Ngày kết thúc" type="date" value={yearForm.endDate}
              onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })}
              InputLabelProps={{ shrink: true }} fullWidth />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setYearDialog({ ...yearDialog, open: false })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSaveYear} variant="contained" disabled={saving || !yearForm.name}
            startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}>Lưu</Button>
        </DialogActions>
      </Dialog>

      {/* Semester Dialog */}
      <Dialog open={semDialog.open} onClose={() => setSemDialog({ ...semDialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>{semDialog.mode === 'add' ? 'Thêm học kỳ' : 'Sửa học kỳ'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField label="Tên học kỳ" placeholder="VD: Học kỳ 1" value={semForm.name}
            onChange={(e) => setSemForm({ ...semForm, name: e.target.value })} fullWidth />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField label="Ngày bắt đầu" type="date" value={semForm.startDate}
              onChange={(e) => setSemForm({ ...semForm, startDate: e.target.value })}
              InputLabelProps={{ shrink: true }} fullWidth />
            <TextField label="Ngày kết thúc" type="date" value={semForm.endDate}
              onChange={(e) => setSemForm({ ...semForm, endDate: e.target.value })}
              InputLabelProps={{ shrink: true }} fullWidth />
          </Box>
          <TextField label="Ngày khóa sổ điểm" type="date" value={semForm.gradeLockDate}
            onChange={(e) => setSemForm({ ...semForm, gradeLockDate: e.target.value })}
            InputLabelProps={{ shrink: true }} fullWidth
            helperText="Từ ngày này trở đi, giáo viên không thể nhập/sửa điểm. Để trống nếu không khóa." />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSemDialog({ ...semDialog, open: false })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSaveSem} variant="contained" disabled={saving || !semForm.name}
            startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}>Lưu</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
