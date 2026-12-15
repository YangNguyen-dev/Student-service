import { useState, useEffect } from 'react';
import useDebounce from '../../hooks/useDebounce';
import { adminService } from '../../services/adminService';
import { useConfirm } from '../../context/useConfirm';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, CircularProgress, Alert,
  TextField, InputAdornment, Avatar, Tooltip, TablePagination, Snackbar,
} from '@mui/material';
import {
  DeleteRounded, SearchRounded, RefreshRounded,
  LockResetRounded, LockRounded, LockOpenRounded,
} from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/ManageAccountsOutlined';

const ROLE_META = {
  ADMIN: { label: 'Quản trị', tone: 'primary' },
  TEACHER: { label: 'Giáo viên', tone: 'primary' },
  STUDENT: { label: 'Học sinh', tone: 'muted' },
};

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [snackbar, setSnackbar] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(25);
  const debouncedSearch = useDebounce(search);
  const confirm = useConfirm();
  const t = useTokens();

  useEffect(() => { setPage(0); }, [debouncedSearch]);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getAllUsers();
      setUsers(data);
    } catch {
      setError('Không thể tải danh sách users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (u) => {
    const ok = await confirm({
      title: 'Xóa tài khoản vĩnh viễn?',
      content: `Bạn sắp XÓA hẳn user "${u.fullName || u.username}" cùng toàn bộ dữ liệu liên quan.\nThao tác này KHÔNG thể khôi phục.\nNếu chỉ muốn tạm vô hiệu hóa, hãy dùng chức năng Khóa tài khoản.`,
      confirmText: 'Xóa vĩnh viễn',
      severity: 'error',
    });
    if (!ok) return;
    try {
      await adminService.deleteUser(u.userId);
      setUsers((prev) => prev.filter((x) => x.userId !== u.userId));
      setSnackbar(`Đã xóa ${u.fullName || u.username}`);
    } catch { setError('Xóa user thất bại'); }
  };

  const handleBan = async (u) => {
    const banned = u.isBanned;
    const ok = await confirm({
      title: banned ? 'Mở khóa tài khoản?' : 'Khóa tài khoản?',
      content: banned
        ? `Mở khóa ${u.fullName || u.username}? Người dùng sẽ có thể đăng nhập trở lại.`
        : `Khóa ${u.fullName || u.username}? Người dùng sẽ không thể đăng nhập cho đến khi được mở khóa.`,
      confirmText: banned ? 'Mở khóa' : 'Khóa tài khoản',
      severity: banned ? 'primary' : 'warning',
    });
    if (!ok) return;
    try {
      if (banned) await adminService.unbanUser(u.userId);
      else await adminService.banUser(u.userId);
      setUsers((prev) => prev.map((x) => x.userId === u.userId ? { ...x, isBanned: !banned } : x));
      setSnackbar(banned ? 'Đã mở khóa' : 'Đã khóa tài khoản');
    } catch { setError('Thao tác thất bại'); }
  };

  const handleResetPassword = async (u) => {
    const ok = await confirm({
      title: 'Reset mật khẩu?',
      content: `Mật khẩu của ${u.fullName || u.username} sẽ được đặt lại thành "123456". Người dùng nên đổi lại ngay sau khi đăng nhập.`,
      confirmText: 'Reset',
      severity: 'warning',
    });
    if (!ok) return;
    try {
      await adminService.resetPassword(u.userId);
      setSnackbar(`Đã reset mật khẩu của ${u.fullName || u.username}`);
    } catch { setError('Reset mật khẩu thất bại'); }
  };

  const filtered = users.filter(
    (u) =>
      (u.fullName || u.username)?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(debouncedSearch.toLowerCase())
  );
  const paged = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Nhân sự"
        title="Người dùng"
        subtitle={`${users.length} tài khoản trong hệ thống — khóa, mở khóa, đặt lại mật khẩu hoặc xóa tài khoản.`}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <TextField
          size="small" placeholder="Tìm theo họ tên hoặc email" value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" sx={{ color: t.faint }} /></InputAdornment> }}
          sx={{ width: { xs: '100%', sm: 320 } }}
        />
        <Tooltip title="Làm mới">
          <IconButton onClick={fetchUsers} size="small" sx={{ color: t.muted }}><RefreshRounded fontSize="small" /></IconButton>
        </Tooltip>
        <Typography variant="body2" sx={{ color: t.faint, ml: 'auto' }}>
          {filtered.length} kết quả
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={28} /></Box>
        ) : (
          <>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Người dùng</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Vai trò</TableCell>
                  <TableCell>Trạng thái</TableCell>
                  <TableCell align="right">Thao tác</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} sx={{ p: 0 }}><EmptyState title="Không có dữ liệu" /></TableCell></TableRow>
                ) : (
                  paged.map((u) => (
                    <TableRow key={u.userId} hover sx={{ opacity: u.isBanned ? 0.6 : 1 }}>
                      <TableCell className="tabular" sx={{ color: t.faint }}>{u.userId}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 30, height: 30, fontSize: 13, fontWeight: 600, backgroundColor: t.primarySoft, color: t.primary }}>
                            {(u.fullName || u.username)?.charAt(0)?.toUpperCase()}
                          </Avatar>
                          <Typography variant="body2" sx={{ color: t.ink, fontWeight: 500 }}>{u.fullName || u.username}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: t.muted }}>{u.email}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {u.roles?.map((r) => (
                            <Tag key={r} tone={ROLE_META[r]?.tone || 'muted'}>{ROLE_META[r]?.label || r}</Tag>
                          ))}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {u.isBanned && <Tag tone="error">Đã khóa</Tag>}
                          {u.status === 'PENDING' && <Tag tone="warning">Chờ duyệt</Tag>}
                          {u.status === 'REJECTED' && <Tag tone="error">Bị từ chối</Tag>}
                          {!u.isBanned && u.status === 'APPROVED' && <Tag tone="success">Hoạt động</Tag>}
                        </Box>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="Reset mật khẩu về 123456">
                          <IconButton size="small" onClick={() => handleResetPassword(u)}
                            sx={{ color: t.muted, '&:hover': { color: t.warning } }}>
                            <LockResetRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={u.isBanned ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}>
                          <IconButton size="small" onClick={() => handleBan(u)}
                            sx={{ color: u.isBanned ? t.success : t.muted, '&:hover': { color: u.isBanned ? t.success : t.error } }}>
                            {u.isBanned ? <LockOpenRounded fontSize="small" /> : <LockRounded fontSize="small" />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Xóa vĩnh viễn">
                          <IconButton size="small" onClick={() => handleDelete(u)}
                            sx={{ color: t.muted, '&:hover': { color: t.error } }}>
                            <DeleteRounded fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div" count={filtered.length} page={page}
            onPageChange={(e, p) => { setPage(p); document.getElementById('main-scroll-container')?.scrollTo({ top: 0, behavior: 'smooth' }); }} rowsPerPage={rowsPerPage}
            rowsPerPageOptions={[25]} labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
          />
          </>
        )}
      </Card>

      <Snackbar open={!!snackbar} autoHideDuration={3000} onClose={() => setSnackbar('')}
        message={snackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </Box>
  );
}
