<<<<<<< HEAD
import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Avatar, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, Chip, Grid,
  useTheme, Tooltip, Collapse,
} from '@mui/material';
import {
  CalendarMonthRounded, AddRounded, DeleteRounded, EditRounded, SaveRounded,
  StarRounded, KeyboardArrowDownRounded,
} from '@mui/icons-material';

export default function SemesterManagement() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
=======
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
>>>>>>> code/unittest
  const [academicYears, setAcademicYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Year dialog
  const [yearDialog, setYearDialog] = useState({ open: false, mode: 'add', data: null });
  const [yearForm, setYearForm] = useState({ name: '', startDate: '', endDate: '' });

  // Semester dialog
  const [semDialog, setSemDialog] = useState({ open: false, mode: 'add', yearId: null, data: null });
<<<<<<< HEAD
  const [semForm, setSemForm] = useState({ name: '', startDate: '', endDate: '', academicYearId: '' });
=======
  const [semForm, setSemForm] = useState({ name: '', startDate: '', endDate: '', gradeLockDate: '', academicYearId: '' });
>>>>>>> code/unittest

  const [saving, setSaving] = useState(false);
  const [expandedYear, setExpandedYear] = useState(null);

<<<<<<< HEAD
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
=======
  const loadData = useCallback(async () => {
>>>>>>> code/unittest
    try {
      const data = await adminService.getAllAcademicYears();
      setAcademicYears(data);
      // Auto-expand first year
<<<<<<< HEAD
      if (data.length > 0 && expandedYear === null) setExpandedYear(data[0].id);
    } catch { setError('Không thể tải dữ liệu'); }
    finally { setLoading(false); }
  };
=======
      if (data.length > 0) setExpandedYear((current) => current === null ? data[0].id : current);
    } catch { setError('Không thể tải dữ liệu'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);
>>>>>>> code/unittest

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
<<<<<<< HEAD
    setSemForm({ name: '', startDate: '', endDate: '', academicYearId: yearId });
=======
    setSemForm({ name: '', startDate: '', endDate: '', gradeLockDate: '', academicYearId: yearId });
>>>>>>> code/unittest
    setSemDialog({ open: true, mode: 'add', yearId, data: null });
  };
  const openEditSem = (sem) => {
    setSemForm({
      name: sem.name, startDate: sem.startDate || '', endDate: sem.endDate || '',
<<<<<<< HEAD
=======
      gradeLockDate: sem.gradeLockDate || '',
>>>>>>> code/unittest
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
<<<<<<< HEAD
      <CircularProgress sx={{ color: '#6C63FF' }} />
=======
      <CircularProgress size={28} />
>>>>>>> code/unittest
    </Box>
  );

  return (
<<<<<<< HEAD
    <Box sx={{
      '@keyframes slideUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'none' } },
      animation: 'slideUp 0.5s ease-out',
    }}>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #8B5CF6, #6C63FF)', boxShadow: '0 4px 20px rgba(139,92,246,0.3)' }}>
          <CalendarMonthRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Quản lý Năm học & Học kỳ</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Tạo và quản lý các năm học, học kỳ</Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<AddRounded />} onClick={openAddYear}
          sx={{ background: 'linear-gradient(135deg, #8B5CF6, #6C63FF)', fontWeight: 600, textTransform: 'none', borderRadius: 2 }}>
          Thêm năm học
        </Button>
      </Box>

      {academicYears.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 8, borderRadius: 3 }}>
          <CalendarMonthRounded sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 600 }}>Chưa có năm học nào</Typography>
          <Typography variant="body2" sx={{ color: 'text.disabled', mb: 3 }}>Bắt đầu bằng cách thêm năm học đầu tiên</Typography>
          <Button variant="contained" startIcon={<AddRounded />} onClick={openAddYear}
            sx={{ background: 'linear-gradient(135deg, #8B5CF6, #6C63FF)' }}>
            Thêm năm học
          </Button>
        </Card>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
=======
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
>>>>>>> code/unittest
          {academicYears.map((year, idx) => {
            const isExpanded = expandedYear === year.id;
            const currentSem = year.semesters?.find(s => s.isCurrent);
            return (
<<<<<<< HEAD
              <Card key={year.id} sx={{
                borderRadius: 3, overflow: 'hidden',
                animation: `slideUp 0.5s ease-out ${idx * 0.08}s both`,
                border: currentSem ? '1px solid' : 'none',
                borderColor: currentSem ? '#8B5CF630' : 'transparent',
              }}>
=======
              <Box key={year.id} sx={{ borderTop: idx === 0 ? 0 : `1px solid ${t.border}` }}>
>>>>>>> code/unittest
                {/* Year header */}
                <Box
                  onClick={() => setExpandedYear(isExpanded ? null : year.id)}
                  sx={{
<<<<<<< HEAD
                    display: 'flex', alignItems: 'center', gap: 2, p: 2.5, cursor: 'pointer',
                    background: isDark
                      ? 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(108,99,255,0.04))'
                      : 'linear-gradient(135deg, rgba(139,92,246,0.06), rgba(108,99,255,0.02))',
                    transition: 'all 0.2s',
                    '&:hover': { background: isDark ? 'rgba(139,92,246,0.12)' : 'rgba(139,92,246,0.08)' },
                  }}
                >
                  <Avatar sx={{ width: 44, height: 44, background: '#8B5CF618', color: '#8B5CF6' }}>
                    <CalendarMonthRounded />
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" sx={{ color: 'text.primary', fontWeight: 700 }}>{year.name}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {year.startDate && year.endDate ? `${year.startDate} → ${year.endDate}` : 'Chưa đặt ngày'}
                      {' • '}{year.semesters?.length || 0} học kỳ
                    </Typography>
                  </Box>
                  {currentSem && (
                    <Chip icon={<StarRounded sx={{ fontSize: 14 }} />} label={`Đang hoạt động: ${currentSem.name}`}
                      size="small" sx={{ fontWeight: 600, backgroundColor: '#8B5CF618', color: '#8B5CF6', border: '1px solid #8B5CF630' }} />
                  )}
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Sửa"><IconButton size="small" onClick={(e) => { e.stopPropagation(); openEditYear(year); }} sx={{ color: '#6C63FF' }}><EditRounded fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Xóa"><IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDeleteYear(year.id); }} sx={{ color: '#FF5252' }}><DeleteRounded fontSize="small" /></IconButton></Tooltip>
                  </Box>
                  <KeyboardArrowDownRounded sx={{ color: 'text.secondary', transition: 'transform 0.3s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
=======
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
>>>>>>> code/unittest
                </Box>

                {/* Semesters collapse */}
                <Collapse in={isExpanded}>
<<<<<<< HEAD
                  <Box sx={{ p: 2.5, pt: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, mt: 1.5 }}>
                      <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600 }}>Danh sách học kỳ</Typography>
                      <Button size="small" startIcon={<AddRounded />} onClick={() => openAddSem(year.id)}
                        sx={{ color: '#8B5CF6', fontWeight: 600, textTransform: 'none' }}>
                        Thêm học kỳ
                      </Button>
                    </Box>
                    {(!year.semesters || year.semesters.length === 0) ? (
                      <Box sx={{ textAlign: 'center', py: 4, border: '1px dashed', borderColor: 'divider', borderRadius: 2 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>Chưa có học kỳ — nhấn "Thêm học kỳ" để tạo</Typography>
                      </Box>
                    ) : (
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Tên học kỳ</TableCell>
                              <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Ngày bắt đầu</TableCell>
                              <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Ngày kết thúc</TableCell>
                              <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }} align="center">Trạng thái</TableCell>
                              <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }} align="center">Hành động</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {year.semesters.map((sem) => (
                              <TableRow key={sem.id} hover sx={{
                                transition: 'all 0.2s',
                                ...(sem.isCurrent && { backgroundColor: isDark ? '#8B5CF608' : '#8B5CF605' }),
                              }}>
                                <TableCell>
                                  <Typography sx={{ fontWeight: 600, color: 'text.primary' }}>{sem.name}</Typography>
                                </TableCell>
                                <TableCell sx={{ color: 'text.secondary' }}>{sem.startDate || '—'}</TableCell>
                                <TableCell sx={{ color: 'text.secondary' }}>{sem.endDate || '—'}</TableCell>
                                <TableCell align="center">
                                  {sem.isCurrent ? (
                                    <Chip icon={<StarRounded sx={{ fontSize: 12 }} />} label="Đang hoạt động" size="small"
                                      sx={{ fontWeight: 700, fontSize: '0.7rem', backgroundColor: '#10B98118', color: '#10B981', border: '1px solid #10B98130' }} />
                                  ) : (
                                    <Chip label="Không hoạt động" size="small" variant="outlined"
                                      sx={{ fontWeight: 500, fontSize: '0.7rem', color: 'text.secondary', borderColor: 'divider' }} />
                                  )}
                                </TableCell>
                                <TableCell align="center">
                                  <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5 }}>
                                    {!sem.isCurrent && (
                                      <Tooltip title="Kích hoạt học kỳ này">
                                        <IconButton size="small" onClick={() => handleSetCurrent(sem.id)} sx={{ color: '#10B981' }}>
                                          <StarRounded fontSize="small" />
=======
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
>>>>>>> code/unittest
                                        </IconButton>
                                      </Tooltip>
                                    )}
                                    <Tooltip title="Sửa">
<<<<<<< HEAD
                                      <IconButton size="small" onClick={() => openEditSem(sem)} sx={{ color: '#6C63FF' }}>
=======
                                      <IconButton size="small" onClick={() => openEditSem(sem)} sx={{ color: t.muted, '&:hover': { color: t.primary } }}>
>>>>>>> code/unittest
                                        <EditRounded fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Xóa">
<<<<<<< HEAD
                                      <IconButton size="small" onClick={() => handleDeleteSem(sem.id)} sx={{ color: '#FF5252' }}>
                                        <DeleteRounded fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                </Collapse>
              </Card>
            );
          })}
        </Box>
=======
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
>>>>>>> code/unittest
      )}

      {/* Year Dialog */}
      <Dialog open={yearDialog.open} onClose={() => setYearDialog({ ...yearDialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>{yearDialog.mode === 'add' ? 'Thêm năm học' : 'Sửa năm học'}</DialogTitle>
<<<<<<< HEAD
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
=======
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
>>>>>>> code/unittest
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
<<<<<<< HEAD
          <Button onClick={() => setYearDialog({ ...yearDialog, open: false })} sx={{ color: 'text.secondary' }}>Hủy</Button>
          <Button onClick={handleSaveYear} variant="contained" disabled={saving || !yearForm.name}
            startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}
            sx={{ background: 'linear-gradient(135deg, #8B5CF6, #6C63FF)' }}>Lưu</Button>
=======
          <Button onClick={() => setYearDialog({ ...yearDialog, open: false })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSaveYear} variant="contained" disabled={saving || !yearForm.name}
            startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}>Lưu</Button>
>>>>>>> code/unittest
        </DialogActions>
      </Dialog>

      {/* Semester Dialog */}
      <Dialog open={semDialog.open} onClose={() => setSemDialog({ ...semDialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>{semDialog.mode === 'add' ? 'Thêm học kỳ' : 'Sửa học kỳ'}</DialogTitle>
<<<<<<< HEAD
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
=======
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
>>>>>>> code/unittest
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
<<<<<<< HEAD
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSemDialog({ ...semDialog, open: false })} sx={{ color: 'text.secondary' }}>Hủy</Button>
          <Button onClick={handleSaveSem} variant="contained" disabled={saving || !semForm.name}
            startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}
            sx={{ background: 'linear-gradient(135deg, #8B5CF6, #6C63FF)' }}>Lưu</Button>
=======
          <TextField label="Ngày khóa sổ điểm" type="date" value={semForm.gradeLockDate}
            onChange={(e) => setSemForm({ ...semForm, gradeLockDate: e.target.value })}
            InputLabelProps={{ shrink: true }} fullWidth
            helperText="Từ ngày này trở đi, giáo viên không thể nhập/sửa điểm. Để trống nếu không khóa." />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSemDialog({ ...semDialog, open: false })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSaveSem} variant="contained" disabled={saving || !semForm.name}
            startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}>Lưu</Button>
>>>>>>> code/unittest
        </DialogActions>
      </Dialog>
    </Box>
  );
}
