import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Tab, Tabs,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import { AddRounded } from '@mui/icons-material';
import { EmptyState, PageHeader, Section, Stat, Tag } from '../../components/ui';
import { AuditTable, FileField, ReasonDialog, StatusTag } from '../../components/feature';
import { ANN_STATUS, ANN_TYPES, PRIORITY, fmtDateTime, fromLocalInput, toLocalInput, useToast } from '../../components/featureUtils';
import { announcementService, openFile, errMsg } from '../../services/featureServices';
import { useConfirm } from '../../context/useConfirm';
import { useAuth } from '../../context/useAuth';
import { useTokens } from '../../theme/tokens';
import AudiencePicker from './AudiencePicker';
import PageIcon from '@mui/icons-material/CampaignOutlined';

const MANUAL_TYPES = ['GENERAL', 'ACADEMIC', 'EXAM', 'EVENT', 'PARENT_MEETING', 'DEADLINE', 'OTHER'];
const EMPTY_FORM = {
  title: '', content: '', type: 'GENERAL', priority: 'NORMAL', link: '', audienceScope: '', audienceValues: [],
  scheduledAt: '', expiresAt: '', removeAttachment: false,
};

/** Quản lý thông báo soạn thủ công (Admin: toàn trường; GV: lớp mình dạy/chủ nhiệm và từng cá nhân). */
export default function AnnouncementManagement() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [filters, setFilters] = useState({ q: '', status: '', priority: '', type: '' });
  const [rows, setRows] = useState([]);
  const [compose, setCompose] = useState(null); // { form, editing }
  const [detailId, setDetailId] = useState(null);
  const [reasonState, setReasonState] = useState(null);

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    return announcementService.list(params).then(setRows).catch((e) => toast.error(errMsg(e)));
  }, [filters, toast]);
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [load]);

  const act = async (fn, msg) => { try { await fn(); toast.ok(msg); load(); } catch (e) { toast.error(errMsg(e)); } };
  const openEdit = async (a) => {
    try {
      const full = await announcementService.get(a.announcementId);
      setCompose({
        editing: full,
        form: {
          ...EMPTY_FORM, ...full, link: full.link || '', audienceValues: full.audienceValues || [],
          scheduledAt: toLocalInput(full.scheduledAt), expiresAt: toLocalInput(full.expiresAt),
        },
      });
    } catch (e) { toast.error(errMsg(e)); }
  };
  const count = (s) => rows.filter((r) => r.status === s).length;

  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline={isAdmin ? 'Quản trị · Thông báo' : 'Giáo viên · Thông báo'} title="Thông báo"
        subtitle={isAdmin ? 'Soạn và gửi thông báo tới toàn trường, vai trò, khối, lớp hoặc từng người. Thông báo chỉ hiển thị trong hệ thống.'
          : 'Gửi thông báo tới lớp bạn chủ nhiệm / giảng dạy, hoặc tới từng học sinh của các lớp đó.'}
        actions={<Button variant="contained" startIcon={<AddRounded />} onClick={() => setCompose({ editing: null, form: { ...EMPTY_FORM, audienceScope: isAdmin ? 'ALL' : 'CLASS' } })}>Soạn thông báo</Button>} />
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Nháp" value={count('DRAFT')} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Hẹn giờ" value={count('SCHEDULED')} tone="primary" /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Đã gửi" value={count('SENT')} tone="success" /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Thu hồi / hết hạn" value={count('RECALLED') + count('EXPIRED')} tone="warning" /></Grid>
      </Grid>
      <Section title="Danh sách thông báo" noPadding>
        <Box sx={{ display: 'flex', gap: 1, p: 2, flexWrap: 'wrap' }}>
          <TextField size="small" label="Tìm tiêu đề / nội dung" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} sx={{ minWidth: 220 }} />
          <TextField size="small" select label="Trạng thái" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} sx={{ minWidth: 140 }}>
            <MenuItem value="">Tất cả</MenuItem>
            {Object.entries(ANN_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Mức ưu tiên" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })} sx={{ minWidth: 140 }}>
            <MenuItem value="">Tất cả</MenuItem>
            {Object.entries(PRIORITY).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Loại" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} sx={{ minWidth: 140 }}>
            <MenuItem value="">Tất cả</MenuItem>
            {[...MANUAL_TYPES, 'REMINDER'].map((k) => <MenuItem key={k} value={k}>{ANN_TYPES[k]}</MenuItem>)}
          </TextField>
        </Box>
        {!rows.length ? <EmptyState title="Chưa có thông báo" /> : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Tiêu đề</TableCell><TableCell>Đối tượng</TableCell><TableCell>Trạng thái</TableCell>
                  <TableCell>Thời gian</TableCell><TableCell align="right">Đã đọc</TableCell><TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((a) => (
                  <TableRow key={a.announcementId} hover>
                    <TableCell sx={{ maxWidth: 300 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{a.title}</Typography>
                      <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                        <Tag>{ANN_TYPES[a.type] || a.type}</Tag>
                        {a.priority !== 'NORMAL' && <StatusTag map={PRIORITY} value={a.priority} />}
                        {a.attachmentName && <Tag tone="info">Đính kèm</Tag>}
                      </Box>
                      {isAdmin && <Typography variant="caption" sx={{ color: t.muted }}>bởi {a.createdByName}</Typography>}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 200 }}>{a.audienceLabel}</TableCell>
                    <TableCell><StatusTag map={ANN_STATUS} value={a.status} /></TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {a.status === 'SCHEDULED' ? `Hẹn ${fmtDateTime(a.scheduledAt)}` : a.sentAt ? `Gửi ${fmtDateTime(a.sentAt)}` : `Tạo ${fmtDateTime(a.createdAt)}`}
                      {a.recalledAt && <Typography variant="caption" sx={{ display: 'block', color: t.muted }}>Thu hồi {fmtDateTime(a.recalledAt)}</Typography>}
                    </TableCell>
                    <TableCell align="right" className="tabular">{a.sentAt ? `${a.readCount}/${a.recipientCount}` : '—'}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Button size="small" onClick={() => setDetailId(a.announcementId)}>Xem</Button>
                      {a.canEdit && <>
                        <Button size="small" onClick={() => openEdit(a)}>Sửa</Button>
                        <Button size="small" onClick={async () => {
                          if (await confirm({ title: 'Gửi ngay?', content: `Gửi "${a.title}" tới ${a.audienceLabel} ngay bây giờ?`, confirmText: 'Gửi' })) {
                            act(() => announcementService.send(a.announcementId), 'Đã gửi thông báo');
                          }
                        }}>Gửi ngay</Button>
                        {a.status === 'SCHEDULED' && <Button size="small" onClick={() => act(() => announcementService.unschedule(a.announcementId), 'Đã hủy hẹn giờ, thông báo chuyển về nháp')}>Hủy hẹn</Button>}
                        <Button size="small" color="error" onClick={async () => {
                          if (await confirm({ title: 'Xóa thông báo?', content: 'Chỉ xóa được thông báo chưa gửi.', confirmText: 'Xóa', severity: 'error' })) {
                            act(() => announcementService.remove(a.announcementId), 'Đã xóa');
                          }
                        }}>Xóa</Button>
                      </>}
                      {a.canRecall && <Button size="small" color="warning" onClick={() => setReasonState({
                        title: 'Thu hồi thông báo', label: 'Lý do thu hồi', confirmText: 'Thu hồi', color: 'warning',
                        description: 'Người nhận sẽ không còn thấy thông báo. Lịch sử gửi và trạng thái đọc vẫn được lưu.',
                        onSubmit: async (reason) => {
                          try { await announcementService.recall(a.announcementId, reason); toast.ok('Đã thu hồi'); load(); } catch (e) { toast.error(errMsg(e)); throw e; }
                        },
                      })}>Thu hồi</Button>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Section>
      {compose && <ComposeDialog state={compose} isAdmin={isAdmin} onClose={() => setCompose(null)}
        onSaved={(msg) => { setCompose(null); toast.ok(msg); load(); }} />}
      <AnnouncementDetail id={detailId} onClose={() => setDetailId(null)} />
      <ReasonDialog state={reasonState} onClose={() => setReasonState(null)} />
      {toast.node}
    </Box>
  );
}

function ComposeDialog({ state, isAdmin, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(state.form);
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState(state.form.scheduledAt ? 'SCHEDULE' : 'SEND_NOW');
  const [busy, setBusy] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (action) => {
    setBusy(true);
    try {
      const data = {
        title: form.title, content: form.content, type: form.type, priority: form.priority, link: form.link || null,
        audienceScope: form.audienceScope, audienceValues: form.audienceValues, action,
        scheduledAt: action === 'SCHEDULE' ? fromLocalInput(form.scheduledAt) : null,
        expiresAt: fromLocalInput(form.expiresAt), removeAttachment: form.removeAttachment,
      };
      if (state.editing) await announcementService.update(state.editing.announcementId, data, file);
      else await announcementService.create(data, file);
      onSaved({ DRAFT: 'Đã lưu nháp', SEND_NOW: 'Đã gửi thông báo', SCHEDULE: 'Đã hẹn giờ gửi' }[action]);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const ready = form.title.trim() && form.content.trim() && form.audienceScope && (form.audienceScope === 'ALL' || form.audienceValues.length);

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{state.editing ? 'Sửa thông báo' : 'Soạn thông báo'}</DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid size={12}><TextField fullWidth label="Tiêu đề" value={form.title} onChange={(e) => set({ title: e.target.value })} inputProps={{ maxLength: 200 }} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField select fullWidth size="small" label="Loại" value={form.type} onChange={(e) => set({ type: e.target.value })}>
              {MANUAL_TYPES.map((k) => <MenuItem key={k} value={k}>{ANN_TYPES[k]}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField select fullWidth size="small" label="Mức ưu tiên" value={form.priority} onChange={(e) => set({ priority: e.target.value })}>
              {Object.entries(PRIORITY).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={12}><TextField fullWidth multiline minRows={5} label="Nội dung" value={form.content} onChange={(e) => set({ content: e.target.value })} /></Grid>
          <Grid size={12}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Đối tượng nhận</Typography>
            <AudiencePicker isAdmin={isAdmin} value={{ audienceScope: form.audienceScope, audienceValues: form.audienceValues }}
              onChange={(v) => set(v)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth size="small" label="Đường dẫn liên quan (VD /student/schedule)" value={form.link} onChange={(e) => set({ link: e.target.value })} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField fullWidth size="small" type="datetime-local" label="Hết hạn hiển thị (tùy chọn)" InputLabelProps={{ shrink: true }}
              value={form.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} />
          </Grid>
          <Grid size={12}>
            <FileField file={file} onChange={setFile} existingName={!form.removeAttachment ? state.editing?.attachmentName : null}
              onRemoveExisting={() => set({ removeAttachment: true })} />
          </Grid>
          <Grid size={12}>
            <ToggleButtonGroup size="small" exclusive value={mode} onChange={(_, v) => v && setMode(v)}>
              <ToggleButton value="SEND_NOW">Gửi ngay</ToggleButton>
              <ToggleButton value="SCHEDULE">Hẹn giờ</ToggleButton>
            </ToggleButtonGroup>
            {mode === 'SCHEDULE' && (
              <TextField size="small" type="datetime-local" label="Thời điểm gửi" InputLabelProps={{ shrink: true }} sx={{ ml: 2 }}
                value={form.scheduledAt} onChange={(e) => set({ scheduledAt: e.target.value })} />
            )}
          </Grid>
          {mode === 'SCHEDULE' && <Grid size={12}><Alert severity="info">Có thể sửa hoặc hủy hẹn trước giờ gửi. Hệ thống kiểm tra mỗi phút.</Alert></Grid>}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Hủy</Button>
        <Button disabled={busy || !form.title.trim()} onClick={() => submit('DRAFT')}>Lưu nháp</Button>
        <Button variant="contained" disabled={busy || !ready || (mode === 'SCHEDULE' && !form.scheduledAt)} onClick={() => submit(mode)}>
          {mode === 'SCHEDULE' ? 'Hẹn giờ gửi' : 'Gửi ngay'}
        </Button>
      </DialogActions>
      {toast.node}
    </Dialog>
  );
}

function AnnouncementDetail({ id, onClose }) {
  // key theo id → mỗi thông báo có state riêng, không cần reset trong effect
  return id ? <AnnouncementDetailBody key={id} id={id} onClose={onClose} /> : null;
}

function AnnouncementDetailBody({ id, onClose }) {
  const t = useTokens();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [a, setA] = useState(null);
  const [recipients, setRecipients] = useState([]);
  const [history, setHistory] = useState([]);
  useEffect(() => {
    announcementService.get(id).then(setA).catch((e) => toast.error(errMsg(e)));
    announcementService.recipients(id).then(setRecipients).catch(() => setRecipients([]));
    announcementService.history(id).then(setHistory).catch(() => setHistory([]));
  }, [id, toast]);
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{a?.title || 'Thông báo'}</DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Nội dung" /><Tab label={`Người nhận (${recipients.length})`} /><Tab label="Nhật ký" />
        </Tabs>
        {tab === 0 && a && (
          <Box>
            <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
              <StatusTag map={ANN_STATUS} value={a.status} /><StatusTag map={PRIORITY} value={a.priority} /><Tag>{ANN_TYPES[a.type] || a.type}</Tag>
            </Box>
            <Typography variant="body2" sx={{ color: t.muted, mb: 1 }}>
              {a.audienceLabel} · bởi {a.createdByName}{a.sentAt && ` · gửi ${fmtDateTime(a.sentAt)}`}{a.expiresAt && ` · hết hạn ${fmtDateTime(a.expiresAt)}`}
            </Typography>
            {a.recallReason && <Alert severity="warning" sx={{ mb: 1.5 }}>Đã thu hồi: {a.recallReason}</Alert>}
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{a.content}</Typography>
            {a.link && <Typography variant="body2" sx={{ mt: 1 }}>Liên kết: {a.link}</Typography>}
            {a.attachmentName && <Button size="small" sx={{ mt: 1 }} onClick={() => openFile(announcementService.attachmentUrl(id)).catch((e) => toast.error(errMsg(e)))}>Tệp đính kèm: {a.attachmentName}</Button>}
          </Box>
        )}
        {tab === 1 && (!recipients.length ? <EmptyState title="Chưa gửi tới ai" /> : (
          <Table size="small">
            <TableHead><TableRow><TableCell>Người nhận</TableCell><TableCell>Trạng thái</TableCell><TableCell>Đọc lúc</TableCell></TableRow></TableHead>
            <TableBody>
              {recipients.map((r) => (
                <TableRow key={r.notificationId}>
                  <TableCell>{r.name}</TableCell>
                  <TableCell>{r.read ? <Tag tone="success">Đã đọc</Tag> : <Tag tone="muted">Chưa đọc</Tag>}{r.archived && <Tag sx={{ ml: 0.5 }}>Lưu trữ</Tag>}</TableCell>
                  <TableCell>{fmtDateTime(r.readAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}
        {tab === 2 && <AuditTable rows={history} />}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Đóng</Button></DialogActions>
      {toast.node}
    </Dialog>
  );
}
