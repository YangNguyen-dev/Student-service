import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Tab, Tabs,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Alert,
} from '@mui/material';
import { AddRounded, SearchRounded } from '@mui/icons-material';
import { PageHeader, Section, EmptyState } from '../../components/ui';
import { StatusTag } from '../../components/feature';
import { BOOKING_STATUS, DAY_LABELS, ROOM_TYPES, fmtDate, isoDate, periodRange, useToast } from '../../components/featureUtils';
import { roomService, errMsg } from '../../services/featureServices';
import { teacherService } from '../../services/teacherService';
import { useConfirm } from '../../context/useConfirm';
import { useTokens } from '../../theme/tokens';
import { RoomCalendarTab } from '../admin/RoomManagement';
import PageIcon from '@mui/icons-material/MeetingRoomOutlined';

const CHANGE_STATUS = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'error' },
  CANCELLED: { label: 'Đã rút', tone: 'muted' },
};
const PERIODS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Giáo viên: xem phòng & lịch phòng, mượn phòng ngoài TKB, đề xuất đổi phòng cho tiết mình dạy. */
export default function TeacherRooms() {
  const [tab, setTab] = useState(0);
  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline="Giáo viên · Phòng học" title="Phòng học"
        subtitle="Xem lịch sử dụng phòng, gửi yêu cầu mượn phòng ngoài thời khóa biểu và đề xuất đổi phòng cho tiết bạn dạy. Admin duyệt các yêu cầu." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Lịch phòng" />
        <Tab label="Mượn phòng" />
        <Tab label="Đổi phòng tiết dạy" />
      </Tabs>
      {tab === 0 && <RoomCalendarTab />}
      {tab === 1 && <MyBookings />}
      {tab === 2 && <MyChangeRequests />}
    </Box>
  );
}

function MyBookings() {
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null);
  const [available, setAvailable] = useState(null);
  const load = useCallback(() => roomService.myBookings().then(setRows).catch((e) => toast.error(errMsg(e))), [toast]);
  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    const d = new Date(); d.setDate(d.getDate() + 1);
    setForm({ date: isoDate(d), periodFrom: 1, periodTo: 2, attendees: '', purpose: '', roomId: '', type: '' });
    setAvailable(null);
  };
  const search = async () => {
    try {
      setAvailable(await roomService.available({
        date: form.date, periodFrom: form.periodFrom, periodTo: form.periodTo,
        type: form.type || undefined, minCapacity: form.attendees || undefined,
      }));
    } catch (e) { toast.error(errMsg(e)); }
  };
  const submit = async () => {
    try {
      await roomService.book({
        roomId: form.roomId, date: form.date, periodFrom: Number(form.periodFrom), periodTo: Number(form.periodTo),
        attendees: form.attendees === '' ? null : Number(form.attendees), purpose: form.purpose,
      });
      toast.ok('Đã gửi yêu cầu, chờ Admin duyệt');
      setForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const cancel = async (b) => {
    if (!await confirm({ title: 'Hủy lượt mượn phòng?', content: `${b.roomName} ngày ${fmtDate(b.date)} (${periodRange(b.periodFrom, b.periodTo)})`, confirmText: 'Hủy lượt mượn', severity: 'warning' })) return;
    try { await roomService.cancelBooking(b.bookingId); toast.ok('Đã hủy'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const today = isoDate(new Date());

  return (
    <Section title="Yêu cầu mượn phòng của tôi" noPadding
      actions={<Button size="small" variant="contained" startIcon={<AddRounded />} onClick={openNew}>Mượn phòng</Button>}>
      {rows.length === 0 ? <EmptyState title="Bạn chưa gửi yêu cầu nào" /> : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow><TableCell>Phòng</TableCell><TableCell>Thời gian</TableCell><TableCell>Mục đích</TableCell><TableCell>Trạng thái</TableCell><TableCell /></TableRow>
            </TableHead>
            <TableBody>
              {rows.map((b) => (
                <TableRow key={b.bookingId} hover>
                  <TableCell>{b.roomName}</TableCell>
                  <TableCell>{fmtDate(b.date)} · {periodRange(b.periodFrom, b.periodTo)}</TableCell>
                  <TableCell>{b.purpose}{b.warnings?.map((w) => <Typography key={w} variant="caption" sx={{ display: 'block', color: t.warning }}>⚠ {w}</Typography>)}</TableCell>
                  <TableCell>
                    <StatusTag map={BOOKING_STATUS} value={b.status} />
                    {b.rejectionReason && <Typography variant="caption" sx={{ display: 'block', color: t.error }}>{b.rejectionReason}</Typography>}
                  </TableCell>
                  <TableCell align="right">
                    {(b.status === 'PENDING' || (b.status === 'APPROVED' && b.date >= today)) && <Button size="small" color="warning" onClick={() => cancel(b)}>Hủy</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={!!form} onClose={() => setForm(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Mượn phòng</DialogTitle>
        {form && (
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth type="date" label="Ngày" value={form.date} inputProps={{ min: today }} InputLabelProps={{ shrink: true }} onChange={(e) => { setForm({ ...form, date: e.target.value, roomId: '' }); setAvailable(null); }} /></Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField select fullWidth label="Từ tiết" value={form.periodFrom} onChange={(e) => { setForm({ ...form, periodFrom: e.target.value, periodTo: Math.max(e.target.value, form.periodTo), roomId: '' }); setAvailable(null); }}>
                  {PERIODS.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField select fullWidth label="Đến tiết" value={form.periodTo} onChange={(e) => { setForm({ ...form, periodTo: e.target.value, roomId: '' }); setAvailable(null); }}>
                  {PERIODS.filter((p) => p >= form.periodFrom).map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6 }}><TextField fullWidth type="number" label="Số người" value={form.attendees} onChange={(e) => setForm({ ...form, attendees: e.target.value })} /></Grid>
              <Grid size={{ xs: 6 }}>
                <TextField select fullWidth label="Loại phòng" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <MenuItem value="">Bất kỳ</MenuItem>
                  {Object.entries(ROOM_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={12}><Button startIcon={<SearchRounded />} variant="outlined" onClick={search}>Tìm phòng trống</Button></Grid>
              {available && (
                <Grid size={12}>
                  {available.length === 0 ? <Alert severity="warning">Không còn phòng trống phù hợp trong khung giờ này.</Alert> : (
                    <TextField select fullWidth label="Phòng còn trống" value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
                      {available.map((r) => <MenuItem key={r.roomId} value={r.roomId}>{r.name} · {ROOM_TYPES[r.type]} · {r.capacity ?? '?'} chỗ</MenuItem>)}
                    </TextField>
                  )}
                </Grid>
              )}
              <Grid size={12}><TextField fullWidth multiline minRows={2} label="Mục đích sử dụng" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" disabled={!form?.roomId || !form?.purpose?.trim()} onClick={submit}>Gửi yêu cầu</Button>
        </DialogActions>
      </Dialog>
      {toast.node}
    </Section>
  );
}

function MyChangeRequests() {
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [schedules, setSchedules] = useState([]);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null); // { schedule, toRoomId, reason, options }
  const load = useCallback(() => {
    teacherService.getMySchedule().then((s) => setSchedules(s.filter((x) => x.scheduleType !== 'CEREMONY'))).catch(() => {});
    roomService.myChangeRequests().then(setRows).catch((e) => toast.error(errMsg(e)));
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const open = async (s) => {
    try {
      const options = await roomService.availableForSlot({ semesterId: s.semesterId, day: s.dayOfWeek, period: s.period, scheduleId: s.scheduleId });
      setForm({ schedule: s, toRoomId: '', reason: '', options: options.filter((r) => r.roomId !== s.roomId) });
    } catch (e) { toast.error(errMsg(e)); }
  };
  const submit = async () => {
    try {
      await roomService.proposeChange({ scheduleId: form.schedule.scheduleId, toRoomId: form.toRoomId, reason: form.reason });
      toast.ok('Đã gửi đề xuất, TKB giữ nguyên cho tới khi Admin duyệt');
      setForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const cancel = async (r) => {
    if (!await confirm({ title: 'Rút đề xuất?', content: r.scheduleLabel, confirmText: 'Rút đề xuất', severity: 'warning' })) return;
    try { await roomService.cancelChange(r.requestId); toast.ok('Đã rút'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const sorted = [...schedules].sort((a, b) => Object.keys(DAY_LABELS).indexOf(a.dayOfWeek) - Object.keys(DAY_LABELS).indexOf(b.dayOfWeek) || a.period - b.period);

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Section title="Tiết dạy của tôi (học kỳ hiện tại)" noPadding>
        {sorted.length === 0 ? <EmptyState title="Chưa có tiết dạy" /> : (
          <TableContainer sx={{ maxHeight: 380 }}>
            <Table size="small" stickyHeader>
              <TableHead><TableRow><TableCell>Thứ · Tiết</TableCell><TableCell>Lớp</TableCell><TableCell>Môn</TableCell><TableCell>Phòng</TableCell><TableCell /></TableRow></TableHead>
              <TableBody>
                {sorted.map((s) => (
                  <TableRow key={s.scheduleId} hover>
                    <TableCell>{DAY_LABELS[s.dayOfWeek]} · tiết {s.period}</TableCell>
                    <TableCell>{s.classroomName}</TableCell>
                    <TableCell>{s.subject || (s.scheduleType === 'HOMEROOM' ? 'Sinh hoạt lớp' : '—')}</TableCell>
                    <TableCell>{s.roomName || <Typography variant="body2" sx={{ color: t.muted }}>Chưa xếp phòng</Typography>}</TableCell>
                    <TableCell align="right"><Button size="small" onClick={() => open(s)}>Đề xuất đổi phòng</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Section>
      <Section title="Đề xuất đã gửi" noPadding>
        {rows.length === 0 ? <EmptyState title="Chưa có đề xuất" /> : (
          <TableContainer>
            <Table size="small">
              <TableHead><TableRow><TableCell>Tiết</TableCell><TableCell>Đổi phòng</TableCell><TableCell>Lý do</TableCell><TableCell>Trạng thái</TableCell><TableCell /></TableRow></TableHead>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.requestId} hover>
                    <TableCell sx={{ maxWidth: 280 }}>{r.scheduleLabel}</TableCell>
                    <TableCell>{r.fromRoomName || 'Chưa xếp phòng'} → {r.toRoomName}</TableCell>
                    <TableCell>{r.reason}</TableCell>
                    <TableCell>
                      <StatusTag map={CHANGE_STATUS} value={r.status} />
                      {r.rejectionReason && <Typography variant="caption" sx={{ display: 'block', color: t.error }}>{r.rejectionReason}</Typography>}
                    </TableCell>
                    <TableCell align="right">{r.status === 'PENDING' && <Button size="small" color="warning" onClick={() => cancel(r)}>Rút</Button>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Section>

      <Dialog open={!!form} onClose={() => setForm(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Đề xuất đổi phòng</DialogTitle>
        {form && (
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2 }}>
              {DAY_LABELS[form.schedule.dayOfWeek]} tiết {form.schedule.period} · Lớp {form.schedule.classroomName} · Phòng hiện tại: <b>{form.schedule.roomName || 'Chưa xếp phòng'}</b>
            </Typography>
            {form.options.length === 0 ? <Alert severity="warning">Không còn phòng trống ở tiết này.</Alert> : (
              <TextField select fullWidth label="Phòng đề xuất (còn trống)" value={form.toRoomId} onChange={(e) => setForm({ ...form, toRoomId: e.target.value })} sx={{ mb: 2 }}>
                {form.options.map((r) => <MenuItem key={r.roomId} value={r.roomId}>{r.name} · {ROOM_TYPES[r.type]} · {r.capacity ?? '?'} chỗ</MenuItem>)}
              </TextField>
            )}
            <TextField fullWidth multiline minRows={2} label="Lý do" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setForm(null)}>Hủy</Button>
          <Button variant="contained" disabled={!form?.toRoomId || !form?.reason?.trim()} onClick={submit}>Gửi đề xuất</Button>
        </DialogActions>
      </Dialog>
      {toast.node}
    </Box>
  );
}
