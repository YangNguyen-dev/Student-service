import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { studentService } from '../../services/studentService';
import { useAuth } from '../../context/useAuth';
import api from '../../services/api';
import {
  Box, Typography, Card, Tabs, Tab, CircularProgress, Alert, Avatar, Badge,
  TextField, Button, Select, MenuItem, FormControl, InputLabel, Snackbar, IconButton,
  InputAdornment, Collapse, Dialog,
} from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { EditRounded, SaveRounded, CameraAltRounded, LockRounded, VisibilityRounded, VisibilityOffRounded, ExpandMoreRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader } from '../../components/ui';
import StudentRecord from '../shared/StudentRecord';
import PageIcon from '@mui/icons-material/AccountCircleOutlined';

/** Một dòng nhãn – giá trị kẻ dòng, như phiếu hồ sơ giấy. */
function FieldRow({ label, children, t }) {
  return (
    <Box sx={{
      display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '170px 1fr' }, columnGap: 2, rowGap: 0.25,
      alignItems: 'center', py: 1.25, borderBottom: `1px solid ${t.border}`,
      '&:last-of-type': { borderBottom: 0 },
    }}>
      <Typography variant="body2" sx={{ color: t.muted }}>{label}</Typography>
      <Box sx={{ color: t.ink, fontSize: '0.95rem', minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

function AccountInfo() {
  const { user, updateAvatar } = useAuth();
  const t = useTokens();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', dateOfBirth: '', gender: '' });
  const fileInputRef = useRef(null);
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const parts = dateStr.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const data = await studentService.getProfile();
      setProfile(data);
      setForm({
        fullName: data.fullName || '',
        email: data.email || '',
        dateOfBirth: data.dateOfBirth || '',
        gender: data.gender || '',
      });
    } catch {
      setError('Không thể tải thông tin');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const data = await studentService.updateProfile({
        fullName: form.fullName || null,
        email: form.email || null,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
      });
      setProfile(data);
      setEditing(false);
      setSuccess('Cập nhật thành công!');
    } catch {
      setError('Cập nhật thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setForm({
      fullName: profile?.fullName || '',
      email: profile?.email || '',
      dateOfBirth: profile?.dateOfBirth || '',
      gender: profile?.gender || '',
    });
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('File quá lớn (tối đa 5MB)');
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post('/avatar/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateAvatar(res.data.avatarUrl);
      setProfile(prev => ({ ...prev, avatarUrl: res.data.avatarUrl }));
      setSuccess('Cập nhật ảnh đại diện thành công!');
    } catch {
      setError('Không thể tải ảnh lên');
    }
  };

  const avatarSrc = profile?.avatarUrl ? `/api${profile.avatarUrl}` : (user?.avatarUrl ? `/api${user.avatarUrl}` : undefined);
  const genderLabel = profile?.gender === 'MALE' ? 'Nam' : profile?.gender === 'FEMALE' ? 'Nữ' : profile?.gender === 'OTHER' ? 'Khác' : '—';

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={32} /></Box>;

  const subtitleParts = [
    profile?.classroomName ? `Lớp ${profile.classroomName}` : 'Chưa có lớp',
    profile?.studentCode && `Mã HS: ${profile.studentCode}`,
  ].filter(Boolean);

  const pwToggle = (show, setShow) => (
    <InputAdornment position="end">
      <IconButton size="small" onClick={() => setShow(!show)}>
        {show ? <VisibilityOffRounded fontSize="small" /> : <VisibilityRounded fontSize="small" />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Box sx={{ maxWidth: 880 }}>
      <PageHeader icon={<PageIcon />}
        overline="Học sinh · Hồ sơ cá nhân"
        title="Thông tin cá nhân"
        subtitle={subtitleParts.join(' · ')}
        actions={!editing ? (
          <Button variant="outlined" startIcon={<EditRounded />} onClick={() => setEditing(true)}>
            Chỉnh sửa
          </Button>
        ) : (
          <>
            <Button onClick={handleCancel} sx={{ color: t.muted }}>Hủy</Button>
            <Button startIcon={<SaveRounded />} onClick={handleSave} variant="contained" disabled={saving}>
              {saving ? <CircularProgress size={18} color="inherit" /> : 'Lưu'}
            </Button>
          </>
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {/* Phiếu hồ sơ học sinh */}
      <Card sx={{ mb: 3 }}>
        <Box sx={{ px: 2.5, py: 1.75, borderBottom: `2px solid ${t.rule}` }}>
          <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.05rem' }}>
            Phiếu hồ sơ học sinh
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' } }}>
          {/* Ảnh hồ sơ */}
          <Box sx={{
            width: { xs: '100%', sm: 220 }, flexShrink: 0, p: 2.5,
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            borderRight: { sm: `1px solid ${t.border}` }, borderBottom: { xs: `1px solid ${t.border}`, sm: 0 },
          }}>
            <Badge
              overlap="circular"
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              badgeContent={
                <IconButton
                  size="small"
                  aria-label="Thay đổi ảnh đại diện"
                  onClick={() => fileInputRef.current?.click()}
                  sx={{
                    width: 30, height: 30, borderRadius: '50%',
                    backgroundColor: t.primary, color: t.paper,
                    border: `2px solid ${t.paper}`,
                    '&:hover': { backgroundColor: t.primaryHover },
                  }}
                >
                  <CameraAltRounded sx={{ fontSize: 15 }} />
                </IconButton>
              }
            >
              <Avatar
                src={avatarSrc}
                sx={{
                  width: 112, height: 112,
                  backgroundColor: t.primarySoft, color: t.primary,
                  border: `1px solid ${t.border}`,
                  fontSize: 44,
                  cursor: avatarSrc ? 'pointer' : 'default',
                }}
                onClick={() => avatarSrc && setPreviewOpen(true)}
              >
                {!avatarSrc && ((profile?.fullName || profile?.username)?.charAt(0)?.toUpperCase() || 'U')}
              </Avatar>
            </Badge>
            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
            <Typography variant="h6" sx={{ color: t.ink, mt: 2, textAlign: 'center' }}>
              {profile?.fullName || profile?.username}
            </Typography>
            <Typography variant="body2" className="tabular" sx={{ color: t.muted }}>
              {profile?.studentCode}
            </Typography>
            <Button
              size="small"
              startIcon={<CameraAltRounded />}
              onClick={() => fileInputRef.current?.click()}
              sx={{ mt: 1.5 }}
            >
              Thay đổi ảnh đại diện
            </Button>
          </Box>

          {/* Thông tin chi tiết */}
          <Box sx={{ flex: 1, minWidth: 0, px: 2.5, py: 1 }}>
            <FieldRow label="Mã học sinh" t={t}>
              <span className="tabular">{profile?.studentCode || '—'}</span>
            </FieldRow>
            <FieldRow label="Tên đăng nhập" t={t}>{profile?.username || '—'}</FieldRow>

            {editing ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, py: 2 }}>
                <TextField label="Họ và tên" size="small" fullWidth value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                <TextField label="Email" size="small" fullWidth value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
                <TextField label="Ngày sinh" type="date" size="small" fullWidth value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  InputLabelProps={{ shrink: true }} />
                <FormControl size="small" fullWidth>
                  <InputLabel>Giới tính</InputLabel>
                  <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} label="Giới tính">
                    <MenuItem value="MALE">Nam</MenuItem>
                    <MenuItem value="FEMALE">Nữ</MenuItem>
                    <MenuItem value="OTHER">Khác</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            ) : (
              <>
                <FieldRow label="Họ và tên" t={t}>{profile?.fullName || '—'}</FieldRow>
                <FieldRow label="Email" t={t}>{profile?.email || '—'}</FieldRow>
                <FieldRow label="Ngày sinh" t={t}>
                  <span className="tabular">{formatDate(profile?.dateOfBirth)}</span>
                </FieldRow>
                <FieldRow label="Giới tính" t={t}>{genderLabel}</FieldRow>
                <FieldRow label="Lớp" t={t}>{profile?.classroomName || 'Chưa có lớp'}</FieldRow>
              </>
            )}
          </Box>
        </Box>
      </Card>

      {/* Change Password Section */}
      <Card>
        <Box
          role="button"
          tabIndex={0}
          onClick={() => setShowPasswordSection(!showPasswordSection)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowPasswordSection(!showPasswordSection); } }}
          sx={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
            px: 2.5, py: 1.75, cursor: 'pointer',
            borderBottom: showPasswordSection ? `1px solid ${t.border}` : 0,
            '&:hover': { backgroundColor: t.subtle },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <LockRounded sx={{ color: t.muted, fontSize: 20 }} />
            <Box>
              <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.05rem' }}>Đổi mật khẩu</Typography>
              <Typography variant="caption" sx={{ color: t.muted }}>Nên đổi mật khẩu định kỳ để bảo vệ tài khoản</Typography>
            </Box>
          </Box>
          <ExpandMoreRounded sx={{ color: t.muted, transform: showPasswordSection ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
        </Box>
        <Collapse in={showPasswordSection}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 2.5, maxWidth: 480 }}>
            <TextField label="Mật khẩu hiện tại" size="small" fullWidth
              type={showCurrent ? 'text' : 'password'}
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              slotProps={{ input: { endAdornment: pwToggle(showCurrent, setShowCurrent) } }} />
            <TextField label="Mật khẩu mới" size="small" fullWidth
              type={showNew ? 'text' : 'password'}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              helperText="Mật khẩu phải có ít nhất 6 ký tự"
              slotProps={{ input: { endAdornment: pwToggle(showNew, setShowNew) } }} />
            <TextField label="Xác nhận mật khẩu mới" size="small" fullWidth
              type={showConfirm ? 'text' : 'password'}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              error={pwForm.confirmPassword !== '' && pwForm.newPassword !== pwForm.confirmPassword}
              helperText={pwForm.confirmPassword !== '' && pwForm.newPassword !== pwForm.confirmPassword ? 'Mật khẩu không khớp' : ''}
              slotProps={{ input: { endAdornment: pwToggle(showConfirm, setShowConfirm) } }} />
            <Button
              variant="contained"
              disabled={!pwForm.currentPassword || !pwForm.newPassword || pwForm.newPassword !== pwForm.confirmPassword || pwForm.newPassword.length < 6 || pwSaving}
              onClick={async () => {
                setPwSaving(true);
                setError('');
                try {
                  await studentService.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
                  setSuccess('Đổi mật khẩu thành công!');
                  setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                  setShowPasswordSection(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } catch (err) {
                  const msg = err.response?.data?.message || 'Mật khẩu hiện tại không đúng';
                  setError(msg);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } finally { setPwSaving(false); }
              }}
              sx={{ alignSelf: 'flex-start', px: 3 }}
            >
              {pwSaving ? <CircularProgress size={20} color="inherit" /> : 'Đổi mật khẩu'}
            </Button>
          </Box>
        </Collapse>
      </Card>

      {/* Avatar Preview Dialog — nền tối toàn màn hình để xem ảnh */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fullScreen
        PaperProps={{
          sx: {
            background: 'rgba(0,0,0,0.92)',
            border: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          },
        }}
        onClick={() => setPreviewOpen(false)}
      >
        <IconButton
          onClick={() => setPreviewOpen(false)}
          sx={{
            position: 'absolute', top: 16, right: 16, zIndex: 1,
            color: 'common.white',
            backgroundColor: 'rgba(255,255,255,0.15)',
            '&:hover': { backgroundColor: 'rgba(255,255,255,0.3)' },
            width: 44, height: 44,
          }}
        >
          <CloseRounded />
        </IconButton>
        <Box
          component="img"
          src={avatarSrc}
          alt="Avatar"
          onClick={(e) => e.stopPropagation()}
          sx={{
            width: '95vw',
            height: '95vh',
            objectFit: 'contain',
          }}
        />
      </Dialog>

      <Snackbar open={!!success} autoHideDuration={3000} onClose={() => setSuccess('')}
        message={success} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} />
    </Box>
  );
}

/**
 * Trang hồ sơ của học sinh: "Tài khoản" (thông tin đăng nhập, ảnh, mật khẩu) và "Hồ sơ học sinh"
 * (lý lịch, tuyển sinh, liên lạc, gia đình, hoàn cảnh, khen thưởng). ?tab=account | record | rewards | ...
 */
export default function StudentProfile() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab');
  const isAccount = !tab || tab === 'account';
  return (
    <Box>
      <Tabs value={isAccount ? 0 : 1} onChange={(_, v) => setParams(v === 0 ? {} : { tab: 'record' })} sx={{ mb: 2 }}>
        <Tab label="Tài khoản" />
        <Tab label="Hồ sơ học sinh" />
      </Tabs>
      {isAccount ? <AccountInfo /> : <StudentRecord overline="Học sinh · Hồ sơ học sinh" />}
    </Box>
  );
}
