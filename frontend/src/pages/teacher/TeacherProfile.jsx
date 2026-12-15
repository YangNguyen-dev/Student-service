import { useState, useEffect, useRef } from 'react';
import { teacherService } from '../../services/teacherService';
import { useAuth } from '../../context/useAuth';
import api from '../../services/api';
import {
  Box, Typography, CircularProgress, Alert, Avatar,
  TextField, Button, Select, MenuItem, FormControl, InputLabel, Snackbar, IconButton,
  InputAdornment, Collapse, Dialog,
} from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { EditRounded, SaveRounded, CancelRounded, CameraAltRounded, VisibilityRounded, VisibilityOffRounded, KeyboardArrowDownRounded } from '@mui/icons-material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Section } from '../../components/ui';
import PageIcon from '@mui/icons-material/AccountCircleOutlined';

/** Một dòng trong "phiếu hồ sơ": nhãn nhỏ bên trái, giá trị bên phải, kẻ dòng phía dưới. */
function InfoRow({ label, children, t }) {
  return (
    <Box sx={{
      display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '180px 1fr' }, gap: { xs: 0.5, sm: 2 },
      alignItems: 'center', py: 1.5, borderBottom: `1px solid ${t.border}`,
      '&:last-of-type': { borderBottom: 0 },
    }}>
      <Typography variant="body2" sx={{ color: t.muted, fontSize: '0.8rem' }}>{label}</Typography>
      <Box sx={{ color: t.ink, fontSize: '0.925rem', minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

export default function TeacherProfile() {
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
      const data = await teacherService.getProfile();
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
      const data = await teacherService.updateProfile({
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

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress size={32} /></Box>;

  const genderLabel = profile?.gender === 'MALE' ? 'Nam' : profile?.gender === 'FEMALE' ? 'Nữ' : profile?.gender === 'OTHER' ? 'Khác' : '—';

  const pwAdornment = (shown, toggle) => ({
    input: {
      endAdornment: (
        <InputAdornment position="end">
          <IconButton size="small" onClick={toggle}>
            {shown ? <VisibilityOffRounded fontSize="small" /> : <VisibilityRounded fontSize="small" />}
          </IconButton>
        </InputAdornment>
      ),
    },
  });

  return (
    <Box sx={{ maxWidth: 760, mx: 'auto' }}>
      <PageHeader icon={<PageIcon />}
        overline="Giáo viên · Hồ sơ"
        title="Thông tin cá nhân"
        subtitle="Xem và chỉnh sửa thông tin của bạn"
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {/* Phiếu hồ sơ */}
      <Section
        title="Phiếu hồ sơ giáo viên"
        sx={{ mb: 3 }}
        actions={!editing ? (
          <Button size="small" variant="outlined" startIcon={<EditRounded />} onClick={() => setEditing(true)}>
            Chỉnh sửa
          </Button>
        ) : (
          <>
            <Button startIcon={<CancelRounded />} onClick={handleCancel} size="small" sx={{ color: t.muted }}>Hủy</Button>
            <Button startIcon={<SaveRounded />} onClick={handleSave} variant="contained" size="small" disabled={saving}>
              {saving ? <CircularProgress size={18} /> : 'Lưu'}
            </Button>
          </>
        )}
      >
        {/* Ảnh + tên */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, pb: 2.5, mb: 1, borderBottom: `1px solid ${t.border}`, flexWrap: 'wrap' }}>
          <Avatar
            src={avatarSrc}
            sx={{
              width: 88, height: 88, fontSize: 34,
              backgroundColor: t.primarySoft, color: t.primary,
              border: `1px solid ${t.border}`,
              cursor: avatarSrc ? 'pointer' : 'default',
            }}
            onClick={() => avatarSrc && setPreviewOpen(true)}
          >
            {!avatarSrc && ((profile?.fullName || profile?.username)?.charAt(0)?.toUpperCase() || 'U')}
          </Avatar>
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="h5" sx={{ color: t.ink }}>
              {profile?.fullName || profile?.username}
            </Typography>
            <Typography variant="body2" className="tabular" sx={{ color: t.muted }}>
              {profile?.teacherCode}
            </Typography>
            <Button
              size="small"
              startIcon={<CameraAltRounded />}
              onClick={() => fileInputRef.current?.click()}
              sx={{ mt: 0.75, px: 0, color: t.primary, '&:hover': { backgroundColor: 'transparent', textDecoration: 'underline' } }}
            >
              Thay đổi ảnh đại diện
            </Button>
          </Box>
        </Box>

        <InfoRow label="Mã giáo viên" t={t}><span className="tabular">{profile?.teacherCode || '—'}</span></InfoRow>
        <InfoRow label="Tên đăng nhập" t={t}>{profile?.username || '—'}</InfoRow>

        {editing ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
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
            <InfoRow label="Họ và tên" t={t}>{profile?.fullName || '—'}</InfoRow>
            <InfoRow label="Email" t={t}>{profile?.email || '—'}</InfoRow>
            <InfoRow label="Ngày sinh" t={t}><span className="tabular">{formatDate(profile?.dateOfBirth)}</span></InfoRow>
            <InfoRow label="Giới tính" t={t}>{genderLabel}</InfoRow>
            <InfoRow label="Môn dạy" t={t}>{profile?.subject?.subjectName || 'Chưa phân công'}</InfoRow>
          </>
        )}
      </Section>

      {/* Change Password Section */}
      <Section noPadding>
        <Box
          sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', px: 2.5, py: 1.75, '&:hover': { backgroundColor: t.subtle } }}
          onClick={() => setShowPasswordSection(!showPasswordSection)}
        >
          <Box>
            <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.05rem' }}>Đổi mật khẩu</Typography>
            <Typography variant="caption" sx={{ color: t.muted }}>Bảo mật tài khoản đăng nhập</Typography>
          </Box>
          <KeyboardArrowDownRounded sx={{ color: t.muted, transform: showPasswordSection ? 'rotate(180deg)' : 'none' }} />
        </Box>
        <Collapse in={showPasswordSection}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, p: 2.5, borderTop: `1px solid ${t.border}` }}>
            <TextField label="Mật khẩu hiện tại" size="small" fullWidth
              type={showCurrent ? 'text' : 'password'}
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              slotProps={pwAdornment(showCurrent, () => setShowCurrent(!showCurrent))} />
            <TextField label="Mật khẩu mới" size="small" fullWidth
              type={showNew ? 'text' : 'password'}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              helperText="Mật khẩu phải có ít nhất 6 ký tự"
              slotProps={pwAdornment(showNew, () => setShowNew(!showNew))} />
            <TextField label="Xác nhận mật khẩu mới" size="small" fullWidth
              type={showConfirm ? 'text' : 'password'}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              error={pwForm.confirmPassword !== '' && pwForm.newPassword !== pwForm.confirmPassword}
              helperText={pwForm.confirmPassword !== '' && pwForm.newPassword !== pwForm.confirmPassword ? 'Mật khẩu không khớp' : ''}
              slotProps={pwAdornment(showConfirm, () => setShowConfirm(!showConfirm))} />
            <Button
              variant="contained"
              disabled={!pwForm.currentPassword || !pwForm.newPassword || pwForm.newPassword !== pwForm.confirmPassword || pwForm.newPassword.length < 6 || pwSaving}
              onClick={async () => {
                setPwSaving(true);
                setError('');
                try {
                  await teacherService.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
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
              {pwSaving ? <CircularProgress size={20} /> : 'Đổi mật khẩu'}
            </Button>
          </Box>
        </Collapse>
      </Section>

      {/* Avatar Preview Dialog */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fullScreen
        PaperProps={{
          sx: {
            backgroundColor: 'rgba(0,0,0,0.92)',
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
