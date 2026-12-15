import { useState, useEffect, useMemo, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Button, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Select, InputLabel, FormControl, Tooltip,
} from '@mui/material';
import {
  AddRounded, DeleteRounded, EditRounded, TouchAppRounded,
  CloseRounded, SaveRounded, CampaignRounded, WarningAmberRounded, HistoryRounded,
} from '@mui/icons-material';
import { roomService, errMsg } from '../../services/featureServices';
import { ROOM_TYPES, fmtDateTime } from '../../components/featureUtils';
import { useConfirm } from '../../context/useConfirm';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/CalendarMonthOutlined';

const HOMEROOM_ID = '__HOMEROOM__';
const CEREMONY_ID = '__CEREMONY__';
const DAYS = [
  { value: 'MONDAY', label: 'Thứ 2' },
  { value: 'TUESDAY', label: 'Thứ 3' },
  { value: 'WEDNESDAY', label: 'Thứ 4' },
  { value: 'THURSDAY', label: 'Thứ 5' },
  { value: 'FRIDAY', label: 'Thứ 6' },
  { value: 'SATURDAY', label: 'Thứ 7' },
];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const CELL_HEIGHT = 58;

export default function ScheduleManagement() {
  const t = useTokens();
  const [schedules, setSchedules] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [dialog, setDialog] = useState({ open: false, mode: 'add', data: null });
  const [form, setForm] = useState({ classId: '', subjectId: '', teacherId: '', day: 'MONDAY', period: 1 });
  const [saving, setSaving] = useState(false);
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');

  // Batch mode state
  const [batchMode, setBatchMode] = useState(false);
  const [batchDeleteMode, setBatchDeleteMode] = useState(false);
  const [batchSubject, setBatchSubject] = useState('');
  const [batchTeacher, setBatchTeacher] = useState('');
  const [batchSaving, setBatchSaving] = useState(false);
  // Phòng học
  const [rooms, setRooms] = useState([]);
  const [freeRoomIds, setFreeRoomIds] = useState(null); // null = chưa kiểm tra
  const [roomHistory, setRoomHistory] = useState(null);
  const confirm = useConfirm();

  // Subject options = real subjects + special types
  const subjectOptions = useMemo(() => [
    ...subjects,
    { subjectId: HOMEROOM_ID, subjectName: 'Sinh hoạt lớp' },
    { subjectId: CEREMONY_ID, subjectName: 'Chào cờ' },
  ], [subjects]);

<<<<<<< HEAD
=======
  // Màu vạch phân biệt môn (chỉ dùng cho vạch mảnh bên trái ô)
  const subjectIndex = useMemo(() => {
    const map = {};
    subjects.forEach((s, i) => { map[s.subjectId] = i; });
    return map;
  }, [subjects]);

>>>>>>> code/unittest
  // Filtered classrooms by selected year
  const filteredClassrooms = useMemo(() => {
    if (!selectedYear) return classrooms;
    return classrooms.filter(c => c.academicYearId?.toString() === selectedYear.toString());
  }, [classrooms, selectedYear]);

  // Get current classroom info
  const currentClassroom = useMemo(
    () => classrooms.find(c => c.classId === selectedClass),
    [classrooms, selectedClass]
  );

  // Filter teachers by selected subject
  const getFilteredTeachers = (subjectId) => {
    if (subjectId === CEREMONY_ID) {
      // Chào cờ → không cần giáo viên
      return [];
    }
    if (subjectId === HOMEROOM_ID) {
      // Sinh hoạt lớp → only homeroom teacher
      if (!currentClassroom?.homeroomTeacherId) return [];
      const ht = teachers.find(tc => tc.id === currentClassroom.homeroomTeacherId);
      return ht ? [ht] : [];
    }
    // Filter teachers who teach this subject
    return teachers.filter(tc => tc.subject?.subjectId === subjectId);
  };

  // Auto-select teacher when subject changes (for dialog form)
  const handleFormSubjectChange = (subjectId) => {
    const filtered = getFilteredTeachers(subjectId);
    setForm(prev => ({
      ...prev,
      subjectId,
      teacherId: filtered.length > 0 ? filtered[0].id : '',
    }));
  };

  // Auto-select teacher when batch subject changes
  const handleBatchSubjectChange = (subjectId) => {
    const filtered = getFilteredTeachers(subjectId);
    setBatchSubject(subjectId);
    setBatchTeacher(filtered.length > 0 ? filtered[0].id : '');
  };

  useEffect(() => {
    (async () => {
      try {
        const [cls, subs, tchs, sems, years] = await Promise.all([
          adminService.getAllClassrooms(),
          adminService.getAllSubjects(),
          adminService.getAllTeachers(),
          adminService.getAllSemesters(),
          adminService.getAllAcademicYears(),
        ]);
        setClassrooms(cls);
        setSubjects(subs);
        setTeachers(tchs);
        setSemesters(sems);
        setAcademicYears(years);
<<<<<<< HEAD
=======
        roomService.list().then(setRooms).catch(() => {});
>>>>>>> code/unittest
        const currentSem = sems.find(s => s.isCurrent);
        const semId = currentSem?.id || '';
        if (currentSem) setSelectedSemester(currentSem.id);
        if (cls.length > 0) {
          setSelectedClass(cls[0].classId);
          setSchedules(await adminService.getSchedulesByClass(cls[0].classId, semId || undefined));
        }
      } catch { setError('Không thể tải dữ liệu'); }
      finally { setLoading(false); }
    })();
  }, []);

  const loadSchedules = async (classId, semId) => {
    if (classId !== undefined) setSelectedClass(classId);
    const cId = classId !== undefined ? classId : selectedClass;
    const sId = semId !== undefined ? semId : selectedSemester;
    try {
      setSchedules(await adminService.getSchedulesByClass(cId, sId || undefined));
    } catch { setError('Không thể tải lịch'); }
  };

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    await loadSchedules(undefined, semId);
  };

  // Click empty cell → open dialog pre-filled with day+period
  const openAddAtCell = (day, period) => {
    if (batchMode) {
      handleBatchCellClick(day, period);
      return;
    }
    const defaultSubject = subjects[0]?.subjectId || '';
    const filtered = getFilteredTeachers(defaultSubject);
    setForm({
      classId: selectedClass,
      subjectId: defaultSubject,
      teacherId: filtered.length > 0 ? filtered[0].id : '',
      day, period, roomId: '', roomChangeReason: '',
    });
    setDialog({ open: true, mode: 'add', data: null });
  };

  const openEdit = (s) => {
    let subjectId = s.subjectId;
    if (!subjectId && s.scheduleType === 'HOMEROOM') subjectId = HOMEROOM_ID;
    else if (!subjectId && s.scheduleType === 'CEREMONY') subjectId = CEREMONY_ID;
    setForm({ classId: s.classId, subjectId, teacherId: s.teacherId, day: s.dayOfWeek, period: s.period || 1, roomId: s.roomId || '', roomChangeReason: '' });
    setDialog({ open: true, mode: 'edit', data: s });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
<<<<<<< HEAD
      const payload = { ...form };
=======
      const payload = { ...form, roomId: form.roomId || null, roomChangeReason: form.roomChangeReason || null };
>>>>>>> code/unittest
      if (selectedSemester) payload.semesterId = selectedSemester;
      if (payload.subjectId === HOMEROOM_ID) {
        payload.subjectId = null;
        payload.scheduleType = 'HOMEROOM';
      } else if (payload.subjectId === CEREMONY_ID) {
        payload.subjectId = null;
        payload.teacherId = null;
<<<<<<< HEAD
=======
        payload.roomId = null; // Chào cờ không cần phòng
>>>>>>> code/unittest
        payload.scheduleType = 'CEREMONY';
      } else {
        payload.scheduleType = null;
      }
      const saved = dialog.mode === 'add'
        ? await adminService.createSchedule(payload)
        : await adminService.updateSchedule(dialog.data.scheduleId, payload);
      const warn = saved?.roomWarnings?.length ? ` Lưu ý phòng: ${saved.roomWarnings.join('; ')}` : '';
      setSuccess((dialog.mode === 'add' ? 'Thêm lịch thành công!' : 'Cập nhật thành công!') + warn);
      setDialog({ open: false, mode: 'add', data: null });
      setTimeout(() => setSuccess(''), 3000);
      await loadSchedules();
    } catch (e) { setError(e.response?.data?.message || 'Lưu thất bại'); }
    finally { setSaving(false); }
  };

  // Kiểm tra phòng trống cho vị trí tiết đang sửa (bỏ qua chính tiết đó)
  useEffect(() => {
    if (!dialog.open || !selectedSemester) { setFreeRoomIds(null); return; }
    let alive = true;
    roomService.availableForSlot({ semesterId: selectedSemester, day: form.day, period: form.period, scheduleId: dialog.data?.scheduleId })
      .then((list) => { if (alive) setFreeRoomIds(new Set(list.map((r) => r.roomId))); })
      .catch(() => { if (alive) setFreeRoomIds(null); });
    return () => { alive = false; };
  }, [dialog.open, dialog.data, form.day, form.period, selectedSemester]);

  const openRoomHistory = async (scheduleId) => {
    try { setRoomHistory(await roomService.scheduleHistory(scheduleId)); } catch (e) { setError(errMsg(e)); }
  };

  const handlePublish = async () => {
    if (!selectedClass || !selectedSemester) return;
    const ok = await confirm({
      title: 'Công bố thời khóa biểu?',
      content: `Gửi thông báo TKB lớp ${currentClassroom?.classroomName || ''} cho toàn bộ học sinh lớp và giáo viên có tiết dạy.`,
      confirmText: 'Công bố',
    });
    if (!ok) return;
    try {
      const res = await roomService.publishSchedule(selectedClass, selectedSemester);
      setSuccess(`Đã công bố TKB tới ${res?.data?.recipients ?? 0} người`);
      setTimeout(() => setSuccess(''), 4000);
    } catch (e) { setError(errMsg(e, 'Công bố thất bại')); }
  };

  const handleDelete = async (scheduleId) => {
    try {
      await adminService.deleteSchedule(scheduleId);
      setSuccess('Xóa thành công!');
      setTimeout(() => setSuccess(''), 3000);
      await loadSchedules();
    } catch { setError('Xóa thất bại'); }
  };

  // Batch delete: click filled cell → delete immediately
  const handleBatchDeleteClick = async (scheduleId) => {
    setBatchSaving(true);
    try {
      await adminService.deleteSchedule(scheduleId);
      await loadSchedules();
    } catch { setError('Xóa thất bại'); }
    finally { setBatchSaving(false); }
  };

  // Batch mode: click cell → create immediately
  const handleBatchCellClick = async (day, period) => {
    if (!batchSubject || !batchTeacher) {
      setError('Vui lòng chọn Môn học và Giáo viên trước khi click ô');
      return;
    }
    setBatchSaving(true);
    try {
      const isHomeroom = batchSubject === HOMEROOM_ID;
      const isCeremony = batchSubject === CEREMONY_ID;
      const payload = {
        classId: selectedClass,
        subjectId: (isHomeroom || isCeremony) ? null : batchSubject,
        teacherId: isCeremony ? null : batchTeacher,
        scheduleType: isHomeroom ? 'HOMEROOM' : isCeremony ? 'CEREMONY' : null,
        day, period,
      };
      if (selectedSemester) payload.semesterId = selectedSemester;
      await adminService.createSchedule(payload);
      await loadSchedules();
    } catch (e) { setError(e.response?.data?.message || 'Thêm thất bại'); }
    finally { setBatchSaving(false); }
  };

  const startBatch = () => {
    const defaultSubject = subjects[0]?.subjectId || '';
    const filtered = getFilteredTeachers(defaultSubject);
    setBatchSubject(defaultSubject);
    setBatchTeacher(filtered.length > 0 ? filtered[0].id : '');
    setBatchMode(true);
  };

  const exitBatch = () => {
    setBatchMode(false);
    setBatchDeleteMode(false);
    setSuccess('');
  };

  // Build grid: rows = periods, cols = days
  const grid = {};
  PERIODS.forEach(p => { grid[p] = {}; DAYS.forEach(d => { grid[p][d.value] = null; }); });
  schedules.forEach(s => {
    if (s.period && grid[s.period]) grid[s.period][s.dayOfWeek] = s;
  });

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 8 }}><CircularProgress size={28} /></Box>;

  const batchSubjectLabel = batchSubject === HOMEROOM_ID ? 'Sinh hoạt lớp' : batchSubject === CEREMONY_ID ? 'Chào cờ' : (subjects.find(s => s.subjectId === batchSubject)?.subjectName || '');
  const batchFilteredTeachers = getFilteredTeachers(batchSubject);
  const dialogFilteredTeachers = getFilteredTeachers(form.subjectId);
  const currentSemesterObj = semesters.find(s => s.id === selectedSemester);

  const subtitleParts = [
    currentClassroom?.classroomName && `Lớp ${currentClassroom.classroomName}`,
    currentSemesterObj && `${currentSemesterObj.name} — ${currentSemesterObj.academicYearName}`,
  ].filter(Boolean);

  return (
<<<<<<< HEAD
    <Box sx={{
      '@keyframes slideUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'none' } },
      animation: 'slideUp 0.5s ease-out',
    }}>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #6C63FF, #9D97FF)', boxShadow: '0 4px 20px rgba(108,99,255,0.3)' }}>
          <ScheduleRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Quản lý thời khóa biểu</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Xếp lịch và quản lý tiết học</Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Năm học</InputLabel>
          <Select value={selectedYear} label="Năm học" onChange={(e) => {
            setSelectedYear(e.target.value);
            // Auto-select first class of the filtered year
            const yearVal = e.target.value;
            const filtered = yearVal ? classrooms.filter(c => c.academicYearId?.toString() === yearVal.toString()) : classrooms;
            if (filtered.length > 0) {
              setSelectedClass(filtered[0].classId);
              loadSchedules(filtered[0].classId);
            }
          }}>
            <MenuItem value="">Tất cả năm</MenuItem>
            {academicYears.map(y => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Chọn lớp</InputLabel>
          <Select value={selectedClass} label="Chọn lớp" onChange={(e) => loadSchedules(e.target.value)}>
            {filteredClassrooms.map(c => (
              <MenuItem key={c.classId} value={c.classId}>
                {c.classroomName}{c.academicYearName && !selectedYear ? ` (${c.academicYearName})` : ''}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 200 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' ⭐' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
        {!batchMode && !batchDeleteMode ? (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="contained" startIcon={<TouchAppRounded />} onClick={startBatch}
              sx={{ background: 'linear-gradient(135deg, #10B981, #34D399)' }}>
=======
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Thời gian"
        title="Thời khóa biểu"
        subtitle={`${subtitleParts.length ? `${subtitleParts.join(' · ')}. ` : ''}Bấm vào ô trống để thêm tiết; di chuột lên tiết đã xếp để sửa hoặc xóa.`}
        actions={!batchMode && !batchDeleteMode ? (
          <>
            <Button variant="outlined" startIcon={<CampaignRounded />} onClick={handlePublish} disabled={!selectedSemester || schedules.length === 0}>
              Công bố TKB
            </Button>
            <Button variant="contained" startIcon={<TouchAppRounded />} onClick={startBatch}>
>>>>>>> code/unittest
              Điền nhanh
            </Button>
            <Button variant="outlined" color="error" startIcon={<DeleteRounded />}
              onClick={() => setBatchDeleteMode(true)}>
              Xóa nhanh
            </Button>
          </>
        ) : (
          <Button variant="outlined" startIcon={<CloseRounded />} onClick={exitBatch} color="error">
            Thoát chế độ {batchMode ? 'điền' : 'xóa'} nhanh
          </Button>
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Năm học</InputLabel>
          <Select value={selectedYear} label="Năm học" onChange={(e) => {
            setSelectedYear(e.target.value);
            // Auto-select first class of the filtered year
            const yearVal = e.target.value;
            const filtered = yearVal ? classrooms.filter(c => c.academicYearId?.toString() === yearVal.toString()) : classrooms;
            if (filtered.length > 0) {
              setSelectedClass(filtered[0].classId);
              loadSchedules(filtered[0].classId);
            }
          }}>
            <MenuItem value="">Tất cả năm</MenuItem>
            {academicYears.map(y => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Chọn lớp</InputLabel>
          <Select value={selectedClass} label="Chọn lớp" onChange={(e) => loadSchedules(e.target.value)}>
            {filteredClassrooms.map(c => (
              <MenuItem key={c.classId} value={c.classId}>
                {c.classroomName}{c.academicYearName && !selectedYear ? ` (${c.academicYearName})` : ''}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 220 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Box>

      {/* Batch toolbar */}
      {batchMode && (
        <Card sx={{ mb: 2, borderLeft: `3px solid ${t.success}` }}>
          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Tag tone="success">Chế độ điền nhanh</Tag>
            <Typography variant="body2" sx={{ color: t.muted }}>Chọn môn + GV, rồi bấm vào ô trống:</Typography>
            <TextField select label="Môn học" value={batchSubject} onChange={(e) => handleBatchSubjectChange(e.target.value)}
              size="small" sx={{ minWidth: 170 }}>
              {subjectOptions.map(s => <MenuItem key={s.subjectId} value={s.subjectId}>{s.subjectName}</MenuItem>)}
            </TextField>
            <TextField select label="Giáo viên" value={batchTeacher} onChange={(e) => setBatchTeacher(e.target.value)}
              size="small" sx={{ minWidth: 200 }}
              disabled={batchSubject === HOMEROOM_ID || batchSubject === CEREMONY_ID}
              helperText={batchSubject === CEREMONY_ID ? 'Chào cờ không cần GV' : batchSubject === HOMEROOM_ID ? 'Tự động: GVCN' : (batchFilteredTeachers.length === 0 ? 'Không có GV dạy môn này' : '')}>
              {batchFilteredTeachers.map(tc => <MenuItem key={tc.id} value={tc.id}>{tc.fullName || tc.username} ({tc.teacherCode})</MenuItem>)}
            </TextField>
            {batchSaving && <CircularProgress size={20} color="success" />}
          </CardContent>
        </Card>
      )}
      {batchDeleteMode && (
        <Card sx={{ mb: 2, borderLeft: `3px solid ${t.error}` }}>
          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Tag tone="error">Chế độ xóa nhanh</Tag>
            <Typography variant="body2" sx={{ color: t.muted }}>Bấm vào tiết có sẵn để xóa ngay — không cần xác nhận</Typography>
            {batchSaving && <CircularProgress size={20} color="error" />}
          </CardContent>
        </Card>
      )}

      {/* Lưới TKB — trình bày như TKB in của nhà trường */}
      <Card>
        <TableContainer>
          <Table size="small" sx={{
            tableLayout: 'fixed', minWidth: 760,
            '& th, & td': { borderRight: `1px solid ${t.border}` },
            '& th:last-of-type, & td:last-of-type': { borderRight: 0 },
          }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 64, textAlign: 'center' }}>Tiết</TableCell>
                {DAYS.map(d => (
                  <TableCell key={d.value} sx={{ textAlign: 'center' }}>{d.label}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {PERIODS.map(p => (
                <TableRow key={p}>
                  <TableCell className="tabular" sx={{
                    textAlign: 'center', fontWeight: 600, color: t.muted, backgroundColor: t.subtle,
                    height: CELL_HEIGHT, p: 0,
                  }}>
                    {p}
                  </TableCell>
                  {DAYS.map(d => {
                    const s = grid[p]?.[d.value];
                    const isHomeroom = s && s.scheduleType === 'HOMEROOM';
                    const isCeremony = s && s.scheduleType === 'CEREMONY';
                    const isSpecial = isHomeroom || isCeremony;
                    const barColor = !s || isSpecial || subjectIndex[s.subjectId] === undefined
                      ? 'transparent'
                      : t.chart[subjectIndex[s.subjectId] % t.chart.length];
                    return (
                      <TableCell key={d.value} sx={{ textAlign: 'center', p: 0, height: CELL_HEIGHT, verticalAlign: 'middle' }}>
                        {s ? (
                          <Box
                            onClick={() => batchDeleteMode ? handleBatchDeleteClick(s.scheduleId) : null}
                            sx={{
                              height: CELL_HEIGHT, px: 1, display: 'flex', flexDirection: 'column',
                              justifyContent: 'center', alignItems: 'center',
                              cursor: batchDeleteMode ? 'pointer' : 'default',
                              position: 'relative',
                              borderLeft: `3px solid ${barColor}`,
                              backgroundColor: isSpecial ? t.subtle : 'transparent',
                              '&:hover .cell-actions': { opacity: 1 },
                              ...(batchDeleteMode && {
                                '&:hover': { backgroundColor: t.errorSoft, outline: `1px solid ${t.error}`, outlineOffset: -1 },
                              }),
                            }}>
                            <Typography variant="body2" noWrap sx={{
                              maxWidth: '100%', fontWeight: 700, fontSize: 13, lineHeight: 1.3,
                              color: isSpecial ? t.muted : t.ink,
                              fontStyle: isSpecial ? 'italic' : 'normal',
                            }}>
                              {s.subject || (isCeremony ? 'Chào cờ' : 'Sinh hoạt lớp')}
                            </Typography>
                            <Typography variant="caption" noWrap sx={{ maxWidth: '100%', color: t.muted, display: 'block', fontSize: 11, lineHeight: 1.3 }}>
                              {isCeremony ? 'Toàn trường' : s.teacherName}
                            </Typography>
                            {!isCeremony && (
                              <Typography variant="caption" noWrap sx={{ maxWidth: '100%', display: 'flex', alignItems: 'center', gap: 0.3, fontSize: 10.5, lineHeight: 1.2, color: s.roomWarnings?.length ? t.warning : (s.roomName ? t.info : t.faint) }}>
                                {s.roomWarnings?.length > 0 && (
                                  <Tooltip title={s.roomWarnings.join(' · ')} arrow><WarningAmberRounded sx={{ fontSize: 12 }} /></Tooltip>
                                )}
                                {s.roomName ? `P. ${s.roomName}` : 'Chưa xếp phòng'}
                              </Typography>
                            )}
                            {!batchDeleteMode && (
                              <Box className="cell-actions" sx={{
                                position: 'absolute', top: 2, right: 2, opacity: 0,
                                transition: 'opacity 0.15s', display: 'flex', gap: 0.25,
                                backgroundColor: t.paper, border: `1px solid ${t.border}`,
                                borderRadius: '3px', p: '1px',
                              }}>
                                <Tooltip title="Sửa" arrow>
                                  <IconButton size="small" onClick={(e) => { e.stopPropagation(); openEdit(s); }}
                                    sx={{ color: t.primary, p: 0.4 }}><EditRounded sx={{ fontSize: 15 }} /></IconButton>
                                </Tooltip>
                                <Tooltip title="Xóa" arrow>
                                  <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleDelete(s.scheduleId); }}
                                    sx={{ color: t.error, p: 0.4 }}><DeleteRounded sx={{ fontSize: 15 }} /></IconButton>
                                </Tooltip>
                              </Box>
                            )}
                            {batchDeleteMode && (
                              <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0, transition: 'opacity 0.15s', '&:hover': { opacity: 1 } }}>
                                <DeleteRounded sx={{ fontSize: 22, color: t.error }} />
                              </Box>
                            )}
                          </Box>
                        ) : (
                          <Tooltip title={batchMode ? `Bấm để thêm ${batchSubjectLabel}` : 'Bấm để thêm tiết'} arrow>
                            <Box
                              onClick={() => openAddAtCell(d.value, p)}
                              sx={{
                                height: CELL_HEIGHT, cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                '& .add-icon': { opacity: batchMode ? 0.5 : 0 },
                                '&:hover': { backgroundColor: batchMode ? t.successSoft : t.subtle },
                                '&:hover .add-icon': { opacity: 1 },
                              }}
                            >
                              <AddRounded className="add-icon" sx={{ fontSize: 16, color: batchMode ? t.success : t.faint }} />
                            </Box>
                          </Tooltip>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Add/Edit Dialog (single mode) */}
      <Dialog open={dialog.open} onClose={() => setDialog({ ...dialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>{dialog.mode === 'add' ? 'Thêm tiết học' : 'Sửa tiết học'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField select label="Thứ" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} fullWidth>
              {DAYS.map(d => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
            </TextField>
            <TextField select label="Tiết" value={form.period} onChange={(e) => setForm({ ...form, period: parseInt(e.target.value) })} fullWidth>
              {PERIODS.map(p => <MenuItem key={p} value={p}>Tiết {p}</MenuItem>)}
            </TextField>
          </Box>
          <TextField select label="Môn học" value={form.subjectId} onChange={(e) => handleFormSubjectChange(e.target.value)} fullWidth>
            {subjectOptions.map(s => <MenuItem key={s.subjectId} value={s.subjectId}>{s.subjectName}</MenuItem>)}
          </TextField>
          <TextField select label="Giáo viên" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} fullWidth
            disabled={form.subjectId === HOMEROOM_ID || form.subjectId === CEREMONY_ID}
            helperText={form.subjectId === CEREMONY_ID ? 'Chào cờ không cần giáo viên' : form.subjectId === HOMEROOM_ID ? 'Tự động chọn GVCN của lớp' : (dialogFilteredTeachers.length === 0 ? 'Không có giáo viên dạy môn này' : '')}>
            {dialogFilteredTeachers.map(tc => <MenuItem key={tc.id} value={tc.id}>{tc.fullName || tc.username} ({tc.teacherCode})</MenuItem>)}
          </TextField>
          {form.subjectId !== CEREMONY_ID && (
            <TextField select label="Phòng học" value={form.roomId || ''} onChange={(e) => setForm({ ...form, roomId: e.target.value })} fullWidth
              helperText={freeRoomIds ? 'Phòng đang bận ở tiết này bị khóa. Sai loại phòng hoặc vượt sức chứa chỉ cảnh báo.' : 'Chọn học kỳ để kiểm tra phòng trống'}>
              <MenuItem value="">Chưa xếp phòng</MenuItem>
              {rooms.filter(r => r.status === 'ACTIVE' || r.roomId === dialog.data?.roomId).map(r => {
                const busy = freeRoomIds && !freeRoomIds.has(r.roomId) && r.roomId !== dialog.data?.roomId;
                const req = subjects.find(x => x.subjectId === form.subjectId)?.requiredRoomType;
                const mismatch = req && req !== r.type;
                return (
                  <MenuItem key={r.roomId} value={r.roomId} disabled={busy}>
                    {r.name} · {ROOM_TYPES[r.type]} · {r.capacity ?? '?'} chỗ
                    {busy ? ' — đang bận' : ''}{mismatch ? ` — môn cần ${ROOM_TYPES[req]}` : ''}{r.status !== 'ACTIVE' ? ' — ngưng sử dụng' : ''}
                  </MenuItem>
                );
              })}
            </TextField>
          )}
          {dialog.mode === 'edit' && dialog.data?.roomId && (form.roomId || '') !== dialog.data.roomId && (
            <TextField label="Lý do đổi phòng" value={form.roomChangeReason || ''} required={!!form.roomId}
              onChange={(e) => setForm({ ...form, roomChangeReason: e.target.value })} fullWidth />
          )}
          {dialog.mode === 'edit' && dialog.data?.roomWarnings?.length > 0 && (
            <Alert severity="warning">{dialog.data.roomWarnings.join(' · ')}</Alert>
          )}
          {dialog.mode === 'edit' && (
            <Button size="small" startIcon={<HistoryRounded />} onClick={() => openRoomHistory(dialog.data.scheduleId)} sx={{ alignSelf: 'flex-start' }}>
              Lịch sử phòng của tiết
            </Button>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog({ ...dialog, open: false })} sx={{ color: t.muted }}>Hủy</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : <SaveRounded />}>Lưu</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!roomHistory} onClose={() => setRoomHistory(null)} maxWidth="md" fullWidth>
        <DialogTitle>Lịch sử phòng của tiết</DialogTitle>
        <DialogContent>
          {roomHistory?.length === 0 ? <Typography variant="body2" sx={{ color: t.muted }}>Chưa có thay đổi phòng.</Typography> : (
            <Table size="small">
              <TableHead><TableRow><TableCell>Thời gian</TableCell><TableCell>Thay đổi</TableCell><TableCell>Hình thức</TableCell><TableCell>Lý do</TableCell><TableCell>Người thực hiện</TableCell></TableRow></TableHead>
              <TableBody>
                {roomHistory?.map(h => (
                  <TableRow key={h.historyId}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDateTime(h.changedAt)}</TableCell>
                    <TableCell>{h.oldRoomName || 'Chưa xếp'} → {h.newRoomName || 'Chưa xếp'}</TableCell>
                    <TableCell>{{ ASSIGN: 'Xếp phòng', DIRECT_CHANGE: 'Admin đổi trực tiếp', REQUEST: 'Duyệt đề xuất GV' }[h.source]}</TableCell>
                    <TableCell>{h.reason || '—'}</TableCell>
                    <TableCell>{h.changedByName || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setRoomHistory(null)}>Đóng</Button></DialogActions>
      </Dialog>
    </Box>
  );
}
