import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import { useConfirm } from '../../context/useConfirm';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, CircularProgress, Alert,
  Snackbar, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import {
  CheckRounded, CloseRounded, RefreshRounded,
} from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/HowToRegOutlined';

const ROLE_META = {
  ADMIN: { label: 'Quản trị', tone: 'primary' },
  TEACHER: { label: 'Giáo viên', tone: 'primary' },
  STUDENT: { label: 'Học sinh', tone: 'muted' },
};

export default function RegistrationApprovals() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const [rejectDialog, setRejectDialog] = useState({ open: false, user: null, reason: '' });
  const confirm = useConfirm();
  const t = useTokens();

  const fetch = async () => {
    setLoading(true);
    try {
      const data = await adminService.getPendingRegistrations();
      setList(data);
    } catch { setError('Không tải được danh sách chờ duyệt'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleApprove = async (u) => {
    const ok = await confirm({
      title: 'Duyệt đăng ký?',
      content: `Duyệt tài khoản "${u.fullName || u.username}" (${u.email}) làm ${u.requestedRole || 'STUDENT'}? Người dùng sẽ có thể đăng nhập ngay sau khi duyệt.`,
      confirmText: 'Duyệt',
      severity: 'primary',
    });
    if (!ok) return;
    try {
      await adminService.approveRegistration(u.userId);
      setList((prev) => prev.filter((x) => x.userId !== u.userId));
      setSnackbar(`Đã duyệt ${u.fullName || u.username}`);
    } catch { setError('Duyệt thất bại'); }
  };

  const openReject = (u) => setRejectDialog({ open: true, user: u, reason: '' });

  const handleReject = async () => {
    const u = rejectDialog.user;
    if (!u) return;
    try {
      await adminService.rejectRegistration(u.userId, rejectDialog.reason);
      setList((prev) => prev.filter((x) => x.userId !== u.userId));
      setRejectDialog({ open: false, user: null, reason: '' });
      setSnackbar(`Đã từ chối ${u.fullName || u.username}`);
    } catch { setError('Từ chối thất bại'); }
  };

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Nhân sự"
        title="Duyệt đăng ký"
        subtitle={loading ? 'Đang tải danh sách…' : `${list.length} tài khoản đang chờ duyệt. Người dùng chỉ đăng nhập được sau khi được duyệt.`}
        actions={
          <Button variant="outlined" size="small" startIcon={<RefreshRounded fontSize="small" />} onClick={fetch}>
            Làm mới
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={28} /></Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Username</TableCell>
                  <TableCell>Họ tên</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Vai trò xin cấp</TableCell>
                  <TableCell>Trạng thái</TableCell>
                  <TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} sx={{ p: 0 }}>
                      <EmptyState title="Không có yêu cầu đăng ký nào đang chờ" />
                    </TableCell>
                  </TableRow>
                ) : list.map((u) => {
                  const role = u.requestedRole || 'STUDENT';
                  return (
                    <TableRow key={u.userId} hover>
                      <TableCell sx={{ color: t.muted }}>{u.username}</TableCell>
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{u.fullName}</TableCell>
                      <TableCell sx={{ color: t.muted }}>{u.email}</TableCell>
                      <TableCell>
                        <Tag tone={ROLE_META[role]?.tone || 'muted'}>{ROLE_META[role]?.label || role}</Tag>
                      </TableCell>
                      <TableCell><Tag tone="warning">Chờ duyệt</Tag></TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Button size="small" variant="outlined" startIcon={<CheckRounded fontSize="small" />} color="success"
                          onClick={() => handleApprove(u)} sx={{ mr: 1 }}>
                          Duyệt
                        </Button>
                        <Button size="small" startIcon={<CloseRounded fontSize="small" />} color="error"
                          onClick={() => openReject(u)}>
                          Từ chối
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <Dialog open={rejectDialog.open} onClose={() => setRejectDialog({ open: false, user: null, reason: '' })} maxWidth="sm" fullWidth>
        <DialogTitle>Từ chối đăng ký</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: t.muted, mb: 2 }}>
            Lý do từ chối (tùy chọn) — sẽ được gửi kèm thông báo cho người đăng ký:
          </Typography>
          <TextField fullWidth multiline rows={3} value={rejectDialog.reason}
            onChange={(e) => setRejectDialog((s) => ({ ...s, reason: e.target.value }))}
            placeholder="VD: Thông tin đăng ký không hợp lệ..." />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialog({ open: false, user: null, reason: '' })} sx={{ color: t.muted }}>Hủy</Button>
          <Button variant="contained" color="error" onClick={handleReject}>Từ chối</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackbar} autoHideDuration={3000} onClose={() => setSnackbar('')}
        message={snackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </Box>
  );
}
