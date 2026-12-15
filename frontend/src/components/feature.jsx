import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography,
  IconButton, Table, TableBody, TableCell, TableHead, TableRow, Tooltip,
} from '@mui/material';
import { AttachFileRounded, ChevronLeftRounded, ChevronRightRounded, CloseRounded } from '@mui/icons-material';
import { useTokens } from '../theme/tokens';
import { Tag } from './ui';
import { AUDIT_TYPES, DAY_LABELS, fmtDate, fmtDateTime, isoDate } from './featureUtils';

/** Thành phần dùng chung cho các phân hệ phòng học, đơn nghỉ, hồ sơ, thông báo. */

export function StatusTag({ map, value }) {
  const m = map[value] || { label: value, tone: 'muted' };
  return <Tag tone={m.tone}>{m.label}</Tag>;
}

// ===== Hộp thoại nhập lý do =====
/** Mở bằng setState({ title, label, onSubmit(reason) }) — lý do bắt buộc khi required. */
export function ReasonDialog({ state, onClose, required = true }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setReason(''); }, [state]);
  if (!state) return null;
  const submit = async () => {
    setBusy(true);
    // onSubmit ném lỗi → giữ hộp thoại mở (nơi gọi tự báo lỗi)
    try { await state.onSubmit(reason.trim()); onClose(); } catch { /* đã báo lỗi ở nơi gọi */ } finally { setBusy(false); }
  };
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{state.title}</DialogTitle>
      <DialogContent>
        {state.description && <Typography variant="body2" sx={{ mb: 2 }}>{state.description}</Typography>}
        <TextField autoFocus fullWidth multiline minRows={3} label={state.label || 'Lý do'} value={reason}
          onChange={(e) => setReason(e.target.value)} sx={{ mt: 1 }} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button variant="contained" color={state.color || 'primary'} disabled={busy || (required && !reason.trim())} onClick={submit}>
          {state.confirmText || 'Xác nhận'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ===== Chọn tệp đính kèm =====
const ACCEPT = '.jpg,.jpeg,.png,.pdf';
const MAX = 5 * 1024 * 1024;
/** Chọn 1 tệp JPG/PNG/PDF ≤ 5MB. existingName: tệp đã có (hiện nút gỡ → onRemove). */
export function FileField({ file, onChange, existingName, onRemoveExisting, label = 'Đính kèm (JPG, PNG, PDF ≤ 5MB)' }) {
  const t = useTokens();
  const [error, setError] = useState('');
  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'pdf'].includes(ext)) { setError('Chỉ nhận JPG, PNG hoặc PDF'); return; }
    if (f.size > MAX) { setError('Tệp vượt quá 5MB'); return; }
    setError('');
    onChange(f);
  };
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Button component="label" size="small" variant="outlined" startIcon={<AttachFileRounded fontSize="small" />}>
          {label}
          <input hidden type="file" accept={ACCEPT} onChange={pick} />
        </Button>
        {file && (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="body2">{file.name}</Typography>
            <IconButton size="small" onClick={() => onChange(null)} aria-label="Bỏ tệp"><CloseRounded fontSize="small" /></IconButton>
          </Box>
        )}
        {!file && existingName && (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ color: t.muted }}>Đang có: {existingName}</Typography>
            {onRemoveExisting && (
              <Tooltip title="Gỡ tệp hiện có"><IconButton size="small" onClick={onRemoveExisting}><CloseRounded fontSize="small" /></IconButton></Tooltip>
            )}
          </Box>
        )}
      </Box>
      {error && <Typography variant="caption" color="error">{error}</Typography>}
    </Box>
  );
}

// ===== Lịch phòng theo tuần =====
const startOfWeek = (d) => {
  const x = new Date(d);
  const diff = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - diff);
  x.setHours(0, 0, 0, 0);
  return x;
};

/**
 * Lưới lịch phòng: cột là ngày trong tuần (T2–T7), hàng là tiết 1–10.
 * loader(from, to) trả về RoomCalendar { entries }.
 */
export function WeekCalendar({ loader, reloadKey }) {
  const t = useTokens();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [result, setResult] = useState({ key: null, entries: [] });
  const days = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  }), [weekStart]);

  // Đang tải = kết quả hiện có chưa ứng với tuần/lần tải lại hiện tại
  const key = `${isoDate(days[0])}|${reloadKey ?? 0}`;
  const loading = result.key !== key;
  const entries = result.entries;
  useEffect(() => {
    let alive = true;
    loader(isoDate(days[0]), isoDate(days[5]))
      .then((cal) => { if (alive) setResult({ key, entries: cal?.entries || [] }); })
      .catch(() => { if (alive) setResult({ key, entries: [] }); });
    return () => { alive = false; };
  }, [loader, days, key]);

  const cell = (date, period) => entries.filter((e) => e.date === isoDate(date) && e.periodFrom <= period && period <= e.periodTo);
  const shift = (n) => setWeekStart((w) => { const x = new Date(w); x.setDate(x.getDate() + n * 7); return x; });

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <IconButton size="small" onClick={() => shift(-1)} aria-label="Tuần trước"><ChevronLeftRounded /></IconButton>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Tuần {fmtDate(isoDate(days[0]))} – {fmtDate(isoDate(days[5]))}
        </Typography>
        <IconButton size="small" onClick={() => shift(1)} aria-label="Tuần sau"><ChevronRightRounded /></IconButton>
        <Button size="small" onClick={() => setWeekStart(startOfWeek(new Date()))}>Tuần này</Button>
        {loading && <Typography variant="caption" sx={{ color: t.muted }}>Đang tải…</Typography>}
        <Box sx={{ flex: 1 }} />
        <Tag tone="primary">TKB</Tag><Tag tone="success">Mượn đã duyệt</Tag><Tag tone="warning">Chờ duyệt</Tag>
      </Box>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 760, tableLayout: 'fixed' }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 64 }}>Tiết</TableCell>
              {days.map((d, i) => (
                <TableCell key={i}>{Object.values(DAY_LABELS)[i]}<br /><Typography variant="caption" sx={{ color: t.muted }}>{fmtDate(isoDate(d))}</Typography></TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {Array.from({ length: 10 }, (_, p) => p + 1).map((p) => (
              <TableRow key={p} sx={p === 6 ? { borderTop: `2px solid ${t.border}` } : undefined}>
                <TableCell sx={{ fontWeight: 600, color: t.muted }}>{p}</TableCell>
                {days.map((d, i) => (
                  <TableCell key={i} sx={{ verticalAlign: 'top', p: 0.5 }}>
                    {cell(d, p).map((e) => {
                      const tone = e.kind === 'SCHEDULE' ? 'primary' : e.status === 'PENDING' ? 'warning' : 'success';
                      return (
                        <Tooltip key={`${e.kind}-${e.refId}`} title={`${e.title}${e.teacherName ? ' · ' + e.teacherName : ''}`}>
                          <Box sx={{ mb: 0.25 }}>
                            <Tag tone={tone} sx={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                              {e.kind === 'SCHEDULE' ? e.title.split(' · ').slice(0, 2).join(' · ') : `Mượn: ${e.title}`}
                            </Tag>
                          </Box>
                        </Tooltip>
                      );
                    })}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Box>
  );
}

/** Bảng nhật ký thao tác (AuditDto[]). */
export function AuditTable({ rows, showEntity = false }) {
  const t = useTokens();
  if (!rows?.length) return <Typography variant="body2" sx={{ color: t.muted, py: 2 }}>Chưa có nhật ký.</Typography>;
  return (
    <Table size="small">
      <TableHead>
        <TableRow><TableCell>Thời gian</TableCell>{showEntity && <TableCell>Đối tượng</TableCell>}<TableCell>Người thực hiện</TableCell><TableCell>Thao tác</TableCell><TableCell>Chi tiết</TableCell></TableRow>
      </TableHead>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDateTime(r.createdAt)}</TableCell>
            {showEntity && <TableCell sx={{ whiteSpace: 'nowrap' }}>{AUDIT_TYPES[r.entityType] || r.entityType} #{r.entityId}</TableCell>}
            <TableCell>{r.actorName || '—'}</TableCell>
            <TableCell><Tag>{r.action}</Tag></TableCell>
            <TableCell sx={{ wordBreak: 'break-word' }}>{r.detail || ''}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
