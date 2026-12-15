import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, IconButton, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { AddRounded, DeleteOutlineRounded, VisibilityRounded } from '@mui/icons-material';
import { EmptyState, Tag } from '../../components/ui';
import { AuditTable, FileField, StatusTag } from '../../components/feature';
import { LEAVE_SESSIONS, LEAVE_STATUS, LEAVE_TYPES, fmtDate, fmtDateTime, isoDate, useToast } from '../../components/featureUtils';
import { leaveService, openFile, errMsg } from '../../services/featureServices';
import { useTokens } from '../../theme/tokens';

const PERIODS = Array.from({ length: 10 }, (_, i) => i + 1);

/** Mô tả các khoảng nghỉ của đơn. */
function rangesText(ranges) {
  return (ranges || []).map((r) => {
    const d = r.fromDate === r.toDate ? fmtDate(r.fromDate) : `${fmtDate(r.fromDate)} – ${fmtDate(r.toDate)}`;
    if (r.session === 'MORNING') return `${d} (sáng)`;
    if (r.session === 'AFTERNOON') return `${d} (chiều)`;
    if (r.session === 'PERIODS') return `${d} (tiết ${r.periodFrom}${r.periodTo !== r.periodFrom ? `–${r.periodTo}` : ''})`;
    return d;
  }).join('; ');
}

const newRange = () => ({ fromDate: isoDate(new Date()), toDate: isoDate(new Date()), session: 'FULL_DAY', periodFrom: 1, periodTo: 1 });

/** Hộp thoại gửi / sửa đơn nghỉ. leave: đơn đang sửa (null = đơn mới). */
export function LeaveFormDialog({ open, leave, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setForm(leave ? {
      leaveType: leave.leaveType, reason: leave.reason, contactPhone: leave.contactPhone || '',
      ranges: leave.ranges.map((r) => ({ ...r, periodFrom: r.periodFrom || 1, periodTo: r.periodTo || 1 })), removeAttachment: false,
    } : { leaveType: 'SICK', reason: '', contactPhone: '', ranges: [newRange()], removeAttachment: false });
  }, [open, leave]);

  if (!open || !form) return null;
  const today = isoDate(new Date());
  const setRange = (i, patch) => setForm({ ...form, ranges: form.ranges.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const retro = form.ranges.some((r) => r.fromDate && r.fromDate < today);
  const invalid = form.ranges.some((r) => !r.fromDate || (r.session === 'FULL_DAY' && r.toDate < r.fromDate));

  const submit = async () => {
    setBusy(true);
    try {
      const data = {
        ...form,
        ranges: form.ranges.map((r) => ({
          fromDate: r.fromDate,
          toDate: r.session === 'FULL_DAY' ? r.toDate : r.fromDate,
          session: r.session,
          periodFrom: r.session === 'PERIODS' ? Number(r.periodFrom) : null,
          periodTo: r.session === 'PERIODS' ? Number(r.periodTo) : null,
        })),
      };
      if (leave) await leaveService.update(leave.leaveId, data, file); else await leaveService.create(data, file);
      onSaved(leave ? 'Đã cập nhật đơn, đơn quay lại trạng thái chờ duyệt' : 'Đã gửi đơn nghỉ');
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{leave ? 'Sửa / bổ sung đơn nghỉ' : 'Gửi đơn nghỉ phép'}</DialogTitle>
      <DialogContent>
        {leave?.status === 'NEED_ADDITIONAL_INFO' && leave.reviewerNote && (
          <Alert severity="info" sx={{ mb: 2 }}>Người duyệt yêu cầu bổ sung: {leave.reviewerNote}</Alert>
        )}
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField select fullWidth label="Loại nghỉ" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
              {Object.entries(LEAVE_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth label="Số điện thoại liên hệ" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </Grid>
          <Grid size={12}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Thời gian nghỉ (có thể thêm nhiều khoảng không liên tiếp)</Typography>
            {form.ranges.map((r, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                <TextField size="small" select label="Hình thức" value={r.session} sx={{ width: 140 }} onChange={(e) => setRange(i, { session: e.target.value })}>
                  {Object.entries(LEAVE_SESSIONS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
                <TextField size="small" type="date" label={r.session === 'FULL_DAY' ? 'Từ ngày' : 'Ngày'} value={r.fromDate} InputLabelProps={{ shrink: true }}
                  onChange={(e) => setRange(i, { fromDate: e.target.value, toDate: r.toDate < e.target.value ? e.target.value : r.toDate })} />
                {r.session === 'FULL_DAY' && (
                  <TextField size="small" type="date" label="Đến ngày" value={r.toDate} InputLabelProps={{ shrink: true }} inputProps={{ min: r.fromDate }}
                    error={r.toDate < r.fromDate} onChange={(e) => setRange(i, { toDate: e.target.value })} />
                )}
                {r.session === 'PERIODS' && (<>
                  <TextField size="small" select label="Từ tiết" value={r.periodFrom} sx={{ width: 100 }} onChange={(e) => setRange(i, { periodFrom: e.target.value, periodTo: Math.max(e.target.value, r.periodTo) })}>
                    {PERIODS.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                  </TextField>
                  <TextField size="small" select label="Đến tiết" value={r.periodTo} sx={{ width: 100 }} onChange={(e) => setRange(i, { periodTo: e.target.value })}>
                    {PERIODS.filter((p) => p >= r.periodFrom).map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                  </TextField>
                </>)}
                {form.ranges.length > 1 && (
                  <IconButton size="small" onClick={() => setForm({ ...form, ranges: form.ranges.filter((_, j) => j !== i) })} aria-label="Xóa khoảng"><DeleteOutlineRounded fontSize="small" /></IconButton>
                )}
              </Box>
            ))}
            {form.ranges.length < 10 && <Button size="small" startIcon={<AddRounded />} onClick={() => setForm({ ...form, ranges: [...form.ranges, newRange()] })}>Thêm khoảng nghỉ</Button>}
            {retro && <Alert severity="info" sx={{ mt: 1 }}>Đơn có ngày nghỉ đã qua — sẽ được ghi nhận là đơn gửi bổ sung (tối đa 30 ngày trước).</Alert>}
          </Grid>
          <Grid size={12}>
            <TextField fullWidth multiline minRows={3} label="Lý do" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </Grid>
          <Grid size={12}>
            <FileField file={file} onChange={setFile} label="Minh chứng (JPG, PNG, PDF ≤ 5MB)"
              existingName={!form.removeAttachment ? leave?.attachmentName : null}
              onRemoveExisting={() => setForm({ ...form, removeAttachment: true })} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" disabled={busy || invalid || !form.reason.trim()} onClick={submit}>{leave ? 'Lưu & gửi lại' : 'Gửi đơn'}</Button>
      </DialogActions>
      {toast.node}
    </Dialog>
  );
}

/** Chi tiết đơn + duyệt (nếu có quyền) + nhật ký. */
export function LeaveDetailDialog({ leaveId, onClose, onChanged }) {
  // key theo leaveId → state (ghi chú, dữ liệu) tự làm mới khi mở đơn khác
  return leaveId ? <LeaveDetailBody key={leaveId} leaveId={leaveId} onClose={onClose} onChanged={onChanged} /> : null;
}

function LeaveDetailBody({ leaveId, onClose, onChanged }) {
  const t = useTokens();
  const toast = useToast();
  const [leave, setLeave] = useState(null);
  const [history, setHistory] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    leaveService.get(leaveId).then(setLeave).catch((e) => toast.error(errMsg(e)));
    leaveService.history(leaveId).then(setHistory).catch(() => setHistory([]));
  }, [leaveId, toast]);

  const review = async (action) => {
    setBusy(true);
    try {
      await leaveService.review(leaveId, action, note);
      onChanged({ APPROVE: 'Đã duyệt đơn', REJECT: 'Đã từ chối đơn', REQUEST_INFO: 'Đã yêu cầu bổ sung thông tin' }[action]);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Đơn nghỉ #{leaveId}</DialogTitle>
      <DialogContent>
        {!leave ? <EmptyState title="Đang tải…" /> : (
          <Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
              <StatusTag map={LEAVE_STATUS} value={leave.status} />
              <Tag tone="primary">{LEAVE_TYPES[leave.leaveType]}</Tag>
              {leave.retroactive && <Tag tone="accent">Gửi bổ sung</Tag>}
              <Typography variant="body2" sx={{ color: t.muted }}>Người duyệt: {leave.approverLabel}</Typography>
            </Box>
            <Grid container spacing={1.5}>
              <Info label="Người gửi" value={`${leave.requesterName}${leave.requesterCode ? ` (${leave.requesterCode})` : ''}${leave.className ? ` · Lớp ${leave.className}` : ''}`} />
              <Info label="Liên hệ" value={leave.contactPhone || '—'} />
              <Info label="Thời gian nghỉ" value={`${rangesText(leave.ranges)} · ${leave.totalDays} ngày`} full />
              <Info label="Lý do" value={leave.reason} full />
              <Info label="Gửi lúc" value={fmtDateTime(leave.createdAt)} />
              <Info label="Xử lý" value={leave.reviewedByName ? `${leave.reviewedByName} · ${fmtDateTime(leave.reviewedAt)}` : '—'} />
              {leave.reviewerNote && <Info label="Ghi chú người duyệt" value={leave.reviewerNote} full />}
            </Grid>
            {leave.attachmentName && (
              <Button size="small" sx={{ mt: 1 }} startIcon={<VisibilityRounded />} onClick={() => openFile(leaveService.attachmentUrl(leaveId)).catch((e) => toast.error(errMsg(e)))}>
                Xem minh chứng: {leave.attachmentName}
              </Button>
            )}
            {leave.canReview && (
              <Box sx={{ mt: 2, p: 2, border: `1px solid ${t.border}`, borderRadius: 1 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Xử lý đơn</Typography>
                <TextField fullWidth multiline minRows={2} size="small" label="Ghi chú (bắt buộc khi từ chối hoặc yêu cầu bổ sung)" value={note} onChange={(e) => setNote(e.target.value)} />
                <Alert severity="info" sx={{ mt: 1 }}>Duyệt đơn không tự thay đổi điểm danh và không tự phân công dạy thay.</Alert>
                <Box sx={{ display: 'flex', gap: 1, mt: 1.5, justifyContent: 'flex-end' }}>
                  <Button disabled={busy || !note.trim()} onClick={() => review('REQUEST_INFO')}>Yêu cầu bổ sung</Button>
                  <Button color="error" disabled={busy || !note.trim()} onClick={() => review('REJECT')}>Từ chối</Button>
                  <Button variant="contained" disabled={busy} onClick={() => review('APPROVE')}>Duyệt</Button>
                </Box>
              </Box>
            )}
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Nhật ký xử lý</Typography>
            <AuditTable rows={history} />
          </Box>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Đóng</Button></DialogActions>
      {toast.node}
    </Dialog>
  );
}

function Info({ label, value, full }) {
  const t = useTokens();
  return (
    <Grid size={{ xs: 12, sm: full ? 12 : 6 }}>
      <Typography variant="caption" sx={{ color: t.muted }}>{label}</Typography>
      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{value}</Typography>
    </Grid>
  );
}

/** Bảng đơn nghỉ. showRequester: hiện cột người gửi. actions(row) → nút bổ sung. */
export function LeaveTable({ rows, showRequester, onView, actions }) {
  const t = useTokens();
  if (!rows.length) return <EmptyState title="Chưa có đơn nghỉ" />;
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>#</TableCell>
            {showRequester && <TableCell>Người gửi</TableCell>}
            <TableCell>Loại</TableCell><TableCell>Thời gian nghỉ</TableCell><TableCell>Lý do</TableCell>
            <TableCell>Trạng thái</TableCell><TableCell align="right">Thao tác</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((l) => (
            <TableRow key={l.leaveId} hover>
              <TableCell className="tabular" sx={{ color: t.faint }}>{l.leaveId}</TableCell>
              {showRequester && (
                <TableCell>{l.requesterName}<Typography variant="caption" sx={{ display: 'block', color: t.muted }}>
                  {l.requesterRole === 'TEACHER' ? 'Giáo viên' : `HS${l.className ? ` · ${l.className}` : ''}`}
                </Typography></TableCell>
              )}
              <TableCell>{LEAVE_TYPES[l.leaveType]}{l.retroactive && <Box><Tag tone="accent">Bổ sung</Tag></Box>}</TableCell>
              <TableCell sx={{ maxWidth: 240 }}>{rangesText(l.ranges)}<Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{l.totalDays} ngày</Typography></TableCell>
              <TableCell sx={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.reason}</TableCell>
              <TableCell>
                <StatusTag map={LEAVE_STATUS} value={l.status} />
                {l.reviewerNote && <Typography variant="caption" sx={{ display: 'block', color: t.muted, maxWidth: 200 }}>{l.reviewerNote}</Typography>}
              </TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                <Button size="small" onClick={() => onView(l)}>Xem</Button>
                {actions?.(l)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
