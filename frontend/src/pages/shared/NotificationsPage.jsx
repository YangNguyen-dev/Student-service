import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert, Box, Button, Card, MenuItem, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import { ArchiveRounded, ArrowBackRounded, DoneAllRounded, UnarchiveRounded } from '@mui/icons-material';
import { EmptyState, PageHeader, Section, Tag } from '../../components/ui';
import { StatusTag } from '../../components/feature';
import { ANN_TYPES, PRIORITY, fmtDateTime, useToast } from '../../components/featureUtils';
import { notificationService, NOTIFICATIONS_CHANGED_EVENT } from '../../services/notificationService';
import { openFile, errMsg } from '../../services/featureServices';
import { useTokens } from '../../theme/tokens';
import PageIcon from '@mui/icons-material/NotificationsNoneOutlined';

const STATUS_TABS = [
  { key: '', label: 'Hộp thư' }, { key: 'UNREAD', label: 'Chưa đọc' }, { key: 'ARCHIVED', label: 'Đã lưu trữ' },
];

/** Hộp thư thông báo của người dùng: lọc, tìm, đọc, lưu trữ. */
export default function NotificationsPage() {
  const t = useTokens();
  const toast = useToast();
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);

  const load = useCallback(() => notificationService.list({ status: status || undefined, type: type || undefined, q: q || undefined })
    .then((d) => setRows(Array.isArray(d) ? d : [])).catch((e) => toast.error(errMsg(e))), [status, type, q, toast]);
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [load]);

  const open = async (n) => {
    if (n.announcementId) { navigate(`/notifications/${n.notificationId}`); return; }
    if (!n.isRead) { try { await notificationService.markRead(n.notificationId); } catch { /* bỏ qua */ } }
    if (n.link) navigate(n.link); else load();
  };
  const archive = async (n, on) => {
    try {
      if (on) await notificationService.archive(n.notificationId); else await notificationService.unarchive(n.notificationId);
      toast.ok(on ? 'Đã lưu trữ' : 'Đã đưa về hộp thư'); load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const readAll = async () => { try { await notificationService.markAllRead(); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <Box sx={{ maxWidth: 920 }}>
      <PageHeader icon={<PageIcon />} overline="Cá nhân · Thông báo" title="Thông báo của tôi"
        actions={<Button startIcon={<DoneAllRounded />} onClick={readAll}>Đánh dấu đã đọc tất cả</Button>} />
      <Tabs value={status} onChange={(_, v) => setStatus(v)} sx={{ mb: 2 }}>
        {STATUS_TABS.map((s) => <Tab key={s.key} value={s.key} label={s.label} />)}
      </Tabs>
      <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" label="Tìm tiêu đề / nội dung" value={q} onChange={(e) => setQ(e.target.value)} sx={{ minWidth: 240 }} />
        <TextField size="small" select label="Loại" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(ANN_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
      </Box>
      {!rows.length ? <EmptyState title="Không có thông báo" /> : rows.map((n) => (
        <Card key={n.notificationId} sx={{
          p: 2, mb: 1, cursor: 'pointer', borderLeft: `3px solid ${n.isRead ? 'transparent' : t.primary}`,
          '&:hover': { backgroundColor: t.subtle },
        }} onClick={() => open(n)}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}>
                {n.priority && n.priority !== 'NORMAL' && <StatusTag map={PRIORITY} value={n.priority} />}
                <Tag>{ANN_TYPES[n.type] || n.type || 'Hệ thống'}</Tag>
                {n.hasAttachment && <Tag tone="info">Đính kèm</Tag>}
                <Typography variant="body2" sx={{ fontWeight: n.isRead ? 400 : 700 }}>{n.title}</Typography>
              </Box>
              {n.message && <Typography variant="body2" sx={{ color: t.muted, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{n.message}</Typography>}
              <Typography variant="caption" sx={{ color: t.faint }}>{n.senderName ? `${n.senderName} · ` : ''}{fmtDateTime(n.createdAt)}</Typography>
            </Box>
            <Button size="small" startIcon={n.status === 'ARCHIVED' ? <UnarchiveRounded /> : <ArchiveRounded />}
              onClick={(e) => { e.stopPropagation(); archive(n, n.status !== 'ARCHIVED'); }}>
              {n.status === 'ARCHIVED' ? 'Bỏ lưu trữ' : 'Lưu trữ'}
            </Button>
          </Box>
        </Card>
      ))}
      {toast.node}
    </Box>
  );
}

/** Chi tiết một thông báo (đánh dấu đã đọc khi mở). */
export function NotificationDetailPage() {
  const { id } = useParams();
  const t = useTokens();
  const toast = useToast();
  const navigate = useNavigate();
  const [n, setN] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    notificationService.detail(id).then((d) => { setN(d); window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT)); })
      .catch((e) => setError(errMsg(e, 'Thông báo không tồn tại hoặc đã bị thu hồi')));
  }, [id]);

  return (
    <Box sx={{ maxWidth: 820 }}>
      <Button size="small" startIcon={<ArrowBackRounded />} onClick={() => navigate('/notifications')} sx={{ mb: 1 }}>Hộp thư</Button>
      {error && <Alert severity="warning">{error}</Alert>}
      {!n && !error && <EmptyState title="Đang tải…" />}
      {n && (
        <Section title={n.title}>
          <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            {n.priority && <StatusTag map={PRIORITY} value={n.priority} />}
            <Tag>{ANN_TYPES[n.type] || n.type}</Tag>
            <Typography variant="caption" sx={{ color: t.muted }}>
              {[n.senderName, n.audienceLabel, fmtDateTime(n.createdAt)].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
          {n.expiresAt && <Typography variant="caption" sx={{ display: 'block', color: t.faint, mb: 1 }}>Hiển thị đến {fmtDateTime(n.expiresAt)}</Typography>}
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{n.content}</Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
            {n.attachmentName && (
              <Button variant="outlined" size="small" onClick={() => openFile(notificationService.attachmentUrl(n.notificationId)).catch((e) => toast.error(errMsg(e)))}>
                Tệp đính kèm: {n.attachmentName}
              </Button>
            )}
            {n.link && <Button size="small" variant="contained" onClick={() => navigate(n.link)}>Đi tới màn hình liên quan</Button>}
          </Box>
        </Section>
      )}
      {toast.node}
    </Box>
  );
}
