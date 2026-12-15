import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, MenuItem,
  Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography, Alert,
} from '@mui/material';
import { AddRounded, EditRounded, DeleteOutlineRounded, BlockRounded, CheckCircleOutlineRounded } from '@mui/icons-material';
import { PageHeader, Section, EmptyState, Tag } from '../../components/ui';
import { WeekCalendar, ReasonDialog } from '../../components/feature';
import { ROOM_TYPES, useToast } from '../../components/featureUtils';
import { roomService, errMsg } from '../../services/featureServices';
import { useConfirm } from '../../context/useConfirm';
import { useTokens } from '../../theme/tokens';
import PageIcon from '@mui/icons-material/MeetingRoomOutlined';

const EMPTY = { name: '', type: 'NORMAL', capacity: '', building: '', floor: '', description: '' };

/** Admin: danh mục phòng, lịch phòng theo tuần, khung giờ tiết học. */
export default function RoomManagement() {
  const [tab, setTab] = useState(0);
  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline="Quản trị · Phòng học" title="Quản lý phòng học"
        subtitle="Danh mục phòng, lịch sử dụng theo tuần và khung giờ các tiết. Phòng đã có lịch sử chỉ có thể ngưng sử dụng, không xóa." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Danh mục phòng" />
        <Tab label="Lịch phòng" />
        <Tab label="Khung giờ tiết học" />
      </Tabs>
      {tab === 0 && <RoomCatalog />}
      {tab === 1 && <RoomCalendarTab />}
      {tab === 2 && <PeriodsTab />}
    </Box>
  );
}

function RoomCatalog() {
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // {..., roomId?}
  const [deact, setDeact] = useState(null); // { room, impact }
  const [reasonState, setReasonState] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRooms(await roomService.list()); } catch (e) { toast.error(errMsg(e, 'Không tải được danh sách phòng')); }
    finally { setLoading(false); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const body = { ...form, capacity: form.capacity === '' ? null : Number(form.capacity), floor: form.floor === '' ? null : Number(form.floor) };
    try {
      if (form.roomId) await roomService.update(form.roomId, body); else await roomService.create(body);
      toast.ok('Đã lưu phòng');
      setForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async (r) => {
    if (!await confirm({ title: 'Xóa phòng?', content: `Xóa phòng ${r.name}? Chỉ xóa được phòng chưa từng được sử dụng.`, confirmText: 'Xóa', severity: 'error' })) return;
    try { await roomService.remove(r.roomId); toast.ok('Đã xóa phòng'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const openDeactivate = async (r) => {
    try { setDeact({ room: r, impact: await roomService.impact(r.roomId) }); } catch (e) { toast.error(errMsg(e)); }
  };

  const doDeactivate = () => setReasonState({
    title: `Ngưng sử dụng phòng ${deact.room.name}`,
    label: 'Lý do (hỏng, bảo trì...)',
    confirmText: 'Ngưng sử dụng',
    color: 'error',
    onSubmit: async (reason) => {
      try {
        await roomService.deactivate(deact.room.roomId, reason);
        toast.ok('Đã ngưng sử dụng phòng; giáo viên liên quan đã được thông báo');
        setDeact(null);
        load();
      } catch (e) { toast.error(errMsg(e)); throw e; }
    },
  });

  const activate = async (r) => {
    try { await roomService.activate(r.roomId); toast.ok('Phòng hoạt động trở lại'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Section title="Danh mục phòng" subtitle={`${rooms.length} phòng`} noPadding
      actions={<Button size="small" variant="contained" startIcon={<AddRounded />} onClick={() => setForm({ ...EMPTY })}>Thêm phòng</Button>}>
      {loading ? <EmptyState title="Đang tải…" /> : rooms.length === 0 ? <EmptyState title="Chưa có phòng nào" hint="Thêm phòng để xếp vào thời khóa biểu" /> : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Tên phòng</TableCell><TableCell>Loại</TableCell><TableCell align="right">Sức chứa</TableCell>
                <TableCell>Vị trí</TableCell><TableCell>Trạng thái</TableCell><TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rooms.map((r) => (
                <TableRow key={r.roomId} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{r.name}<Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{r.description}</Typography></TableCell>
                  <TableCell>{ROOM_TYPES[r.type]}</TableCell>
                  <TableCell align="right">{r.capacity ?? '—'}</TableCell>
                  <TableCell>{[r.building, r.floor != null ? `tầng ${r.floor}` : null].filter(Boolean).join(', ') || '—'}</TableCell>
                  <TableCell>
                    {r.status === 'ACTIVE' ? <Tag tone="success">Hoạt động</Tag> : (
                      <Tooltip title={r.inactiveReason || ''}><span><Tag tone="error">Ngưng sử dụng</Tag></span></Tooltip>
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Tooltip title="Sửa"><IconButton size="small" onClick={() => setForm({ ...r, capacity: r.capacity ?? '', floor: r.floor ?? '', building: r.building ?? '', description: r.description ?? '' })}><EditRounded fontSize="small" /></IconButton></Tooltip>
                    {r.status === 'ACTIVE'
                      ? <Tooltip title="Ngưng sử dụng"><IconButton size="small" onClick={() => openDeactivate(r)}><BlockRounded fontSize="small" /></IconButton></Tooltip>
                      : <Tooltip title="Kích hoạt lại"><IconButton size="small" onClick={() => activate(r)}><CheckCircleOutlineRounded fontSize="small" /></IconButton></Tooltip>}
                    <Tooltip title="Xóa"><IconButton size="small" onClick={() => remove(r)}><DeleteOutlineRounded fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={!!form} onClose={() => setForm(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{form?.roomId ? 'Sửa phòng' : 'Thêm phòng'}</DialogTitle>
        {form && (
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth required label="Tên phòng (duy nhất)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select fullWidth label="Loại phòng" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {Object.entries(ROOM_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth type="number" label="Sức chứa" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth label="Tòa nhà" value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth type="number" label="Tầng" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} /></Grid>
              <Grid size={12}><TextField fullWidth multiline minRows={2} label="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" disabled={!form?.name?.trim()} onClick={save}>Lưu</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deact} onClose={() => setDeact(null)} maxWidth="md" fullWidth>
        <DialogTitle>Ngưng sử dụng phòng {deact?.room.name}</DialogTitle>
        {deact && (
          <DialogContent>
            <Alert severity="warning" sx={{ mb: 2 }}>
              Các lượt mượn sắp tới sẽ bị từ chối/hủy và giáo viên được thông báo. Các tiết TKB dưới đây vẫn giữ phòng cho tới khi bạn xếp lại phòng khác
              (trang Thời khóa biểu sẽ cảnh báo).
            </Alert>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Tiết TKB bị ảnh hưởng ({deact.impact.schedules.length})</Typography>
            {deact.impact.schedules.length === 0 ? <Typography variant="body2" sx={{ color: t.muted, mb: 2 }}>Không có</Typography> : (
              <Box component="ul" sx={{ mt: 0, mb: 2 }}>{deact.impact.schedules.map((s) => <li key={s.id}><Typography variant="body2">{s.description} — {s.teacherName || 'chưa có GV'}</Typography></li>)}</Box>
            )}
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Lượt mượn sắp tới ({deact.impact.bookings.length})</Typography>
            {deact.impact.bookings.length === 0 ? <Typography variant="body2" sx={{ color: t.muted }}>Không có</Typography> : (
              <Box component="ul" sx={{ mt: 0 }}>{deact.impact.bookings.map((b) => <li key={b.id}><Typography variant="body2">{b.description} — {b.teacherName} ({b.status})</Typography></li>)}</Box>
            )}
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setDeact(null)}>Đóng</Button>
          <Button variant="contained" color="error" onClick={doDeactivate}>Tiếp tục ngưng sử dụng</Button>
        </DialogActions>
      </Dialog>
      <ReasonDialog state={reasonState} onClose={() => setReasonState(null)} />
      {toast.node}
    </Section>
  );
}

/** Lịch phòng theo tuần (dùng cho Admin và GV). */
export function RoomCalendarTab() {
  const [rooms, setRooms] = useState([]);
  const [roomId, setRoomId] = useState('');
  useEffect(() => {
    roomService.list().then((rs) => { setRooms(rs); if (rs.length) setRoomId(rs[0].roomId); }).catch(() => {});
  }, []);
  const loader = useCallback((from, to) => (roomId ? roomService.calendar(roomId, from, to) : Promise.resolve({ entries: [] })), [roomId]);
  const room = rooms.find((r) => r.roomId === roomId);
  return (
    <Card sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        <TextField select size="small" label="Phòng" value={roomId} onChange={(e) => setRoomId(e.target.value)} sx={{ minWidth: 240 }}>
          {rooms.map((r) => <MenuItem key={r.roomId} value={r.roomId}>{r.name} · {ROOM_TYPES[r.type]}{r.status !== 'ACTIVE' ? ' (ngưng)' : ''}</MenuItem>)}
        </TextField>
        {room && <Typography variant="body2">Sức chứa: {room.capacity ?? '—'} · {room.label}</Typography>}
        {room && room.status !== 'ACTIVE' && <Tag tone="error">Ngưng sử dụng: {room.inactiveReason}</Tag>}
      </Box>
      {roomId ? <WeekCalendar loader={loader} /> : <EmptyState title="Chưa có phòng" />}
    </Card>
  );
}

function PeriodsTab() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  useEffect(() => { roomService.periods().then(setItems).catch(() => {}); }, []);
  const setField = (i, k, v) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const save = async () => {
    try {
      const body = items.map((p) => ({ ...p, startTime: p.startTime.length === 5 ? `${p.startTime}:00` : p.startTime, endTime: p.endTime.length === 5 ? `${p.endTime}:00` : p.endTime }));
      setItems(await roomService.updatePeriods(body));
      toast.ok('Đã lưu khung giờ');
    } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Section title="Khung giờ tiết học" subtitle="Dùng để hiển thị giờ trên lịch phòng và đơn nghỉ theo tiết"
      actions={<Button size="small" variant="contained" onClick={save}>Lưu</Button>}>
      <Grid container spacing={1.5}>
        {items.map((p, i) => (
          <Grid key={p.periodNumber} size={{ xs: 12, sm: 6, md: 4 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Typography sx={{ width: 56, fontWeight: 600 }}>Tiết {p.periodNumber}</Typography>
              <TextField size="small" type="time" value={p.startTime?.slice(0, 5) || ''} onChange={(e) => setField(i, 'startTime', e.target.value)} />
              <TextField size="small" type="time" value={p.endTime?.slice(0, 5) || ''} onChange={(e) => setField(i, 'endTime', e.target.value)} />
            </Box>
          </Grid>
        ))}
      </Grid>
      {toast.node}
    </Section>
  );
}
