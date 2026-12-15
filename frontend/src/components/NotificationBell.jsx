import { useState, useEffect, useCallback, useRef } from 'react';
import {
  IconButton, Badge, Menu, MenuItem, Typography, Box, Divider, Button,
  Tooltip, CircularProgress,
} from '@mui/material';
import { NotificationsRounded, DoneAllRounded } from '@mui/icons-material';
import { notificationService, NOTIFICATIONS_CHANGED_EVENT } from '../services/notificationService';
import { useNavigate } from 'react-router-dom';
import { useTokens } from '../theme/tokens';

const POLL_INTERVAL_MS = 30000;

/** Icon chuông + dropdown danh sách thông báo. Poll 30s một lần. */
export default function NotificationBell({ color }) {
  const t = useTokens();
  const iconColor = color || t.muted;
  const [anchor, setAnchor] = useState(null);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const pollTimer = useRef(null);
  const navigate = useNavigate();

  const refreshCount = useCallback(async () => {
    try {
      const c = await notificationService.unreadCount();
      setUnread(c);
    } catch { /* ignore */ }
  }, []);

  const refreshItems = useCallback(async () => {
    try {
      const data = await notificationService.list();
      setItems(Array.isArray(data) ? data : []);
    } catch { setItems([]); }
  }, []);

  const openMenu = async (e) => {
    setAnchor(e.currentTarget);
    setLoading(true);
    try { await refreshItems(); }
    finally { setLoading(false); }
  };

  const closeMenu = () => setAnchor(null);

  const handleMarkAll = async () => {
    try {
      await notificationService.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch { /* ignore */ }
  };

  const handleClickItem = async (n) => {
    if (!n.isRead) {
      try {
        await notificationService.markRead(n.notificationId);
        setItems((prev) => prev.map((x) => x.notificationId === n.notificationId ? { ...x, isRead: true } : x));
        setUnread((c) => Math.max(0, c - 1));
      } catch { /* ignore */ }
    }
    closeMenu();
    // Thông báo soạn thủ công / nhắc việc → trang chi tiết (nội dung đầy đủ, tệp đính kèm)
    if (n.announcementId) navigate(`/notifications/${n.notificationId}`);
    else if (n.link) navigate(n.link);
  };

  useEffect(() => {
    refreshCount();
    pollTimer.current = setInterval(refreshCount, POLL_INTERVAL_MS);
    return () => clearInterval(pollTimer.current);
  }, [refreshCount]);

  useEffect(() => {
    const handleChanges = () => {
      refreshCount();
      if (anchor) refreshItems();
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, handleChanges);
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, handleChanges);
  }, [anchor, refreshCount, refreshItems]);

  const formatTime = (iso) => {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      const diff = (Date.now() - d.getTime()) / 1000;
      if (diff < 60) return 'Vừa xong';
      if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
      if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
      return d.toLocaleDateString('vi-VN');
    } catch { return iso; }
  };

  return (
    <>
      <Tooltip title="Thông báo">
        <IconButton onClick={openMenu} size="small" aria-label="Thông báo"
          sx={{ color: iconColor, width: 34, height: 34, '&:hover': { backgroundColor: t.subtle, color: t.primary } }}>
          <Badge badgeContent={unread} color="error" max={99}
            overlap="circular" invisible={unread === 0}>
            <NotificationsRounded fontSize="small" />
          </Badge>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={closeMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        slotProps={{ paper: { sx: { width: 380, maxHeight: 500, mt: 0.5 } }, list: { sx: { py: 0 } } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.25 }}>
          <Typography variant="h6" component="div" sx={{ fontSize: '1rem', color: t.ink }}>
            Thông báo
            {unread > 0 && (
              <Typography component="span" variant="caption" className="tabular"
                sx={{ color: t.muted, ml: 1, fontFamily: 'inherit', fontWeight: 400 }}>
                ({unread} chưa đọc)
              </Typography>
            )}
          </Typography>
          {items.some((n) => !n.isRead) && (
            <Button size="small" startIcon={<DoneAllRounded />} onClick={handleMarkAll}
              sx={{ fontSize: '0.75rem' }}>
              Đọc tất cả
            </Button>
          )}
        </Box>
        <Divider sx={{ my: '0 !important' }} />
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}><CircularProgress size={20} /></Box>
        ) : items.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: t.muted }}>Không có thông báo</Typography>
          </Box>
        ) : items.map((n) => (
          <MenuItem key={n.notificationId} onClick={() => handleClickItem(n)}
            sx={{
              whiteSpace: 'normal', alignItems: 'flex-start', py: 1.25, pl: 1.75,
              borderLeft: `3px solid ${n.isRead ? 'transparent' : t.primary}`,
              borderBottom: `1px solid ${t.border}`,
              '&:last-of-type': { borderBottom: 0 },
              '&:hover': { backgroundColor: t.subtle },
            }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: n.isRead ? 400 : 700, color: n.isRead ? t.muted : t.ink, mb: 0.3 }}>
                {n.priority === 'URGENT' && <Box component="span" sx={{ color: t.error, mr: 0.5 }}>[Khẩn]</Box>}
                {n.priority === 'IMPORTANT' && <Box component="span" sx={{ color: t.warning, mr: 0.5 }}>[Quan trọng]</Box>}
                {n.title}
              </Typography>
              {n.message && (
                <Typography variant="caption" sx={{ color: t.muted, display: 'block', lineHeight: 1.45 }}>
                  {n.message}
                </Typography>
              )}
              <Typography variant="caption" sx={{ color: t.faint, fontSize: '0.7rem' }}>
                {formatTime(n.createdAt)}
              </Typography>
            </Box>
          </MenuItem>
        ))}
        <Divider sx={{ my: '0 !important' }} />
        <Box sx={{ textAlign: 'center', py: 0.75 }}>
          <Button size="small" onClick={() => { closeMenu(); navigate('/notifications'); }}>Xem tất cả thông báo</Button>
        </Box>
      </Menu>
    </>
  );
}
