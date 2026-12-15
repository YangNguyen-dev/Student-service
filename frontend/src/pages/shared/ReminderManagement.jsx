import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { AddRounded } from '@mui/icons-material';
import { EmptyState, PageHeader, Section, Tag } from '../../components/ui';
import { fmtDateTime, fromLocalInput, toLocalInput, useToast } from '../../components/featureUtils';
import { announcementService, errMsg } from '../../services/featureServices';
import { useConfirm } from '../../context/useConfirm';
import { useAuth } from '../../context/useAuth';
import { useTokens } from '../../theme/tokens';
import AudiencePicker from './AudiencePicker';
import PageIcon from '@mui/icons-material/AlarmOutlined';

const REMINDER_CATEGORIES = {
  EXAM: 'Lịch thi / kiểm tra', PARENT_MEETING: 'Họp phụ huynh', DEADLINE: 'Hạn nộp', ACTIVITY: 'Hoạt động',
  GRADE_ENTRY: 'Hạn nhập điểm', PROFILE_UPDATE: 'Cập nhật hồ sơ',
};
const OFFSETS = [
  { v: 0, label: 'Đúng giờ' }, { v: 15, label: '15 phút trước' }, { v: 60, label: '1 giờ trước' },
  { v: 180, label: '3 giờ trước' }, { v: 1440, label: '1 ngày trước' }, { v: 4320, label: '3 ngày trước' }, { v: 10080, label: '1 tuần trước' },
];
const offsetLabel = (m) => OFFSETS.find((o) => o.v === m)?.label
  || (m % 1440 === 0 ? `${m / 1440} ngày trước` : m % 60 === 0 ? `${m / 60} giờ trước` : `${m} phút trước`);

const EMPTY = { title: '', description: '', category: 'EXAM', eventTime: '', offsets: [1440, 60], audienceScope: '', audienceValues: [], link: '' };

/**
 * Nhắc việc theo sự kiện: hệ thống tự gửi thông báo tại các mốc trước sự kiện, không gửi trùng.
 * Sửa giờ sự kiện → lịch nhắc tính lại; hủy sự kiện → dừng nhắc.
 */
export default function ReminderManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => announcementService.reminders().then(setRows).catch((e) => toast.error(errMsg(e))), [toast]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setBusy(true);
    try {
      const body = {
        title: form.title, description: form.description || null, category: form.category, eventTime: fromLocalInput(form.eventTime),
        offsets: form.offsets, audienceScope: form.audienceScope, audienceValues: form.audienceValues, link: form.link || null,
      };
      if (form.eventId) await announcementService.updateReminder(form.eventId, body); else await announcementService.createReminder(body);
      setForm(null); toast.ok('Đã lưu sự kiện nhắc việc'); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const cancel = async (r) => {
    if (!await confirm({ title: 'Hủy sự kiện?', content: `Hủy "${r.title}". Các mốc nhắc chưa gửi sẽ dừng.`, confirmText: 'Hủy sự kiện', severity: 'warning' })) return;
    try { await announcementService.cancelReminder(r.eventId); toast.ok('Đã hủy sự kiện'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const toggleOffset = (v) => setForm((f) => ({ ...f, offsets: f.offsets.includes(v) ? f.offsets.filter((x) => x !== v) : [...f.offsets, v].sort((a, b) => b - a) }));
  const ready = form && form.title.trim() && form.eventTime && form.offsets.length && form.audienceScope && (form.audienceScope === 'ALL' || form.audienceValues.length);

  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline={isAdmin ? 'Quản trị · Nhắc việc' : 'Giáo viên · Nhắc việc'} title="Nhắc việc"
        subtitle="Tạo sự kiện (thi, họp phụ huynh, hạn nộp…) và chọn mốc nhắc. Hệ thống tự gửi thông báo đúng mốc, không gửi trùng; đổi giờ hoặc hủy sự kiện sẽ cập nhật lịch nhắc."
        actions={<Button variant="contained" startIcon={<AddRounded />} onClick={() => setForm({ ...EMPTY, audienceScope: isAdmin ? 'ALL' : 'CLASS' })}>Tạo sự kiện</Button>} />
      <Section title="Sự kiện nhắc việc" noPadding>
        {!rows.length ? <EmptyState title="Chưa có sự kiện" /> : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Sự kiện</TableCell><TableCell>Thời gian</TableCell><TableCell>Đối tượng</TableCell>
                  <TableCell>Mốc nhắc</TableCell><TableCell>Trạng thái</TableCell><TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.eventId} hover>
                    <TableCell sx={{ maxWidth: 260 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.title}</Typography>
                      <Typography variant="caption" sx={{ color: t.muted }}>{REMINDER_CATEGORIES[r.category]}{isAdmin && ` · ${r.createdByName}`}</Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDateTime(r.eventTime)}</TableCell>
                    <TableCell sx={{ maxWidth: 180 }}>{r.audienceLabel}</TableCell>
                    <TableCell sx={{ maxWidth: 260 }}>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {r.offsets.map((o) => {
                          const sent = r.deliveries?.some((d) => d.version === r.version && d.offsetMinutes === o);
                          return <Tag key={o} tone={sent ? 'success' : 'muted'}>{offsetLabel(o)}{sent ? ' ✓' : ''}</Tag>;
                        })}
                      </Box>
                      {r.status === 'ACTIVE' && r.upcoming?.length > 0 && (
                        <Typography variant="caption" sx={{ color: t.muted }}>Lần nhắc tới: {fmtDateTime(r.upcoming[0])}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {r.status === 'CANCELLED' ? <Tag tone="error">Đã hủy</Tag>
                        : new Date(r.eventTime) < new Date() ? <Tag tone="muted">Đã diễn ra</Tag> : <Tag tone="success">Đang nhắc</Tag>}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {r.canEdit && <>
                        <Button size="small" onClick={() => setForm({ ...EMPTY, ...r, description: r.description || '', link: r.link || '', eventTime: toLocalInput(r.eventTime) })}>Sửa</Button>
                        <Button size="small" color="warning" onClick={() => cancel(r)}>Hủy</Button>
                      </>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Section>

      {form && (
        <Dialog open onClose={() => setForm(null)} maxWidth="md" fullWidth>
          <DialogTitle>{form.eventId ? 'Sửa sự kiện' : 'Tạo sự kiện nhắc việc'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              <Grid size={{ xs: 12, sm: 8 }}><TextField fullWidth label="Tên sự kiện" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField select fullWidth label="Loại" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {Object.entries(REMINDER_CATEGORIES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={12}><TextField fullWidth multiline minRows={2} label="Mô tả" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth type="datetime-local" label="Thời gian diễn ra" InputLabelProps={{ shrink: true }} value={form.eventTime}
                  onChange={(e) => setForm({ ...form, eventTime: e.target.value })} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth label="Đường dẫn liên quan (tùy chọn)" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
              </Grid>
              <Grid size={12}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Mốc nhắc (tối đa 6)</Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {OFFSETS.map((o) => (
                    <Chip key={o.v} label={o.label} color={form.offsets.includes(o.v) ? 'primary' : 'default'}
                      variant={form.offsets.includes(o.v) ? 'filled' : 'outlined'} onClick={() => toggleOffset(o.v)} />
                  ))}
                </Box>
              </Grid>
              <Grid size={12}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Đối tượng nhận</Typography>
                <AudiencePicker isAdmin={isAdmin} value={{ audienceScope: form.audienceScope, audienceValues: form.audienceValues }}
                  onChange={(v) => setForm((f) => ({ ...f, ...v }))} />
              </Grid>
              {form.eventId && <Grid size={12}><Alert severity="info">Đổi thời gian sự kiện sẽ tính lại các mốc nhắc; nếu đã có nhắc được gửi, người nhận sẽ được báo thời gian mới.</Alert></Grid>}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)}>Đóng</Button>
            <Button variant="contained" disabled={busy || !ready || form.offsets.length > 6} onClick={save}>Lưu</Button>
          </DialogActions>
        </Dialog>
      )}
      {toast.node}
    </Box>
  );
}
