import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useThemeMode } from '../context/useThemeMode';
import {
  Box, TextField, Button, Typography, Link, Alert,
  InputAdornment, IconButton, CircularProgress, MenuItem, Tooltip,
} from '@mui/material';
import {
  Visibility, VisibilityOff, PersonOutline, LockOutlined,
  EmailOutlined, BadgeOutlined, LightModeOutlined, DarkModeOutlined, ArrowBackRounded,
} from '@mui/icons-material';
import { useTokens } from '../theme/tokens';
import { AuthBrandPanel, SchoolBrand } from '../components/AuthBrand';

const ROLES = [
  { value: 'STUDENT', label: 'Học sinh' },
  { value: 'TEACHER', label: 'Giáo viên' },
];

const STEPS = [
  'Điền thông tin và chọn vai trò Học sinh hoặc Giáo viên.',
  'Quản trị viên nhà trường kiểm tra và duyệt đăng ký.',
  'Sau khi được duyệt, đăng nhập bằng tên đăng nhập đã tạo.',
];

/** Cột trái (desktop): thương hiệu trường + các bước đăng ký. */
function BrandPanel() {
  return (
    <AuthBrandPanel heading="Tham gia hệ thống của nhà trường">
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {STEPS.map((s, i) => (
          <Box component="li" key={s} sx={{ display: 'flex', gap: 1.5, py: 1, alignItems: 'center' }}>
            <Box sx={{
              width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center',
              fontWeight: 700, fontSize: '0.85rem', color: '#fff', background: 'linear-gradient(100deg, #3567C4, #2C59AE)',
            }}>{i + 1}</Box>
            <Typography variant="body2" sx={{ color: 'inherit', lineHeight: 1.6 }}>{s}</Typography>
          </Box>
        ))}
      </Box>
    </AuthBrandPanel>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { toggleTheme } = useThemeMode();
  const t = useTokens();

  const [form, setForm] = useState({
    username: '', fullName: '', email: '', password: '', confirmPassword: '', role: 'STUDENT',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (field) => (e) => { setForm((prev) => ({ ...prev, [field]: e.target.value })); setError(''); };

  const validate = () => {
    if (!form.username.trim()) return 'Vui lòng nhập tên đăng nhập';
    if (form.username.trim().length < 3) return 'Tên đăng nhập phải có ít nhất 3 ký tự';
    if (!form.fullName.trim()) return 'Vui lòng nhập họ và tên';
    if (!form.email.trim()) return 'Vui lòng nhập email';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Email không hợp lệ';
    if (!form.password) return 'Vui lòng nhập mật khẩu';
    if (form.password.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự';
    if (form.password !== form.confirmPassword) return 'Mật khẩu xác nhận không khớp';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setSuccess('');
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setLoading(true);
    try {
      await register(form.username, form.password, form.email, form.role, form.fullName);
      setSuccess('Đăng ký đã được gửi đi và đang chờ quản trị viên duyệt. Bạn sẽ có thể đăng nhập sau khi được duyệt.');
      setTimeout(() => navigate('/login'), 3500);
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng ký thất bại.');
    } finally { setLoading(false); }
  };

  const adornIcon = { color: t.faint, fontSize: 20 };
  const adorn = (icon) => ({ startAdornment: <InputAdornment position="start">{icon}</InputAdornment> });

  return (
    <Box sx={{
      minHeight: '100vh', display: 'grid',
      gridTemplateColumns: { xs: '1fr', md: '5fr 6fr' }, backgroundColor: t.bg,
    }}>
      <BrandPanel />

      {/* Cột form */}
      <Box sx={{ display: 'flex', flexDirection: 'column', backgroundColor: t.bg, minHeight: '100vh' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: { xs: 2, sm: 3 }, py: 2 }}>
          <Button startIcon={<ArrowBackRounded fontSize="small" />} onClick={() => navigate('/')}
            sx={{ color: t.muted, '&:hover': { color: t.ink, backgroundColor: t.subtle } }}>
            Trang chủ
          </Button>
          <Tooltip title={t.isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
            <IconButton onClick={toggleTheme} size="small" sx={{ color: t.muted, '&:hover': { color: t.ink, backgroundColor: t.subtle } }}>
              {t.isDark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', px: { xs: 2.5, sm: 4 }, pb: 6 }}>
          <Box sx={{
            width: '100%', maxWidth: 540, backgroundColor: t.paper, border: `1px solid ${t.border}`, borderRadius: 4,
            boxShadow: t.isDark ? 'none' : '0 12px 32px rgba(34,66,111,.08)', p: { xs: 2.5, sm: 5 },
          }}>
            {/* Nhận diện trên mobile */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, mb: 4 }}>
              <SchoolBrand />
            </Box>

            <Box sx={{ mb: 3, pb: 2, borderBottom: `1px solid ${t.border}` }}>
              <Typography variant="overline" component="div" sx={{ color: t.accent }}>Tài khoản</Typography>
              <Typography variant="h4" component="h1" sx={{ color: t.ink }}>Đăng ký</Typography>
              <Typography variant="body2" sx={{ color: t.muted, mt: 0.75 }}>
                Tạo tài khoản mới. Tài khoản chỉ dùng được sau khi quản trị viên duyệt.
              </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2.5 }}>{success}</Alert>}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 2, rowGap: 2.25, mb: 3 }}>
                <TextField id="register-role" fullWidth select label="Vai trò" value={form.role} onChange={handleChange('role')}
                  sx={{ gridColumn: '1 / -1' }} InputProps={adorn(<BadgeOutlined sx={adornIcon} />)}>
                  {ROLES.map((r) => <MenuItem key={r.value} value={r.value}>{r.label}</MenuItem>)}
                </TextField>
                <TextField id="register-username" fullWidth label="Tên đăng nhập" value={form.username} onChange={handleChange('username')} autoFocus
                  InputProps={adorn(<PersonOutline sx={adornIcon} />)} />
                <TextField id="register-fullname" fullWidth label="Họ và tên" value={form.fullName} onChange={handleChange('fullName')}
                  InputProps={adorn(<BadgeOutlined sx={adornIcon} />)} />
                <TextField id="register-email" fullWidth label="Email" type="email" value={form.email} onChange={handleChange('email')}
                  sx={{ gridColumn: '1 / -1' }} InputProps={adorn(<EmailOutlined sx={adornIcon} />)} />
                <TextField id="register-password" fullWidth label="Mật khẩu" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange('password')}
                  helperText="Ít nhất 6 ký tự"
                  InputProps={{
                    ...adorn(<LockOutlined sx={adornIcon} />),
                    endAdornment: <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: t.muted }}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                        {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                      </IconButton>
                    </InputAdornment>,
                  }} />
                <TextField id="register-confirm-password" fullWidth label="Xác nhận mật khẩu" type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={handleChange('confirmPassword')}
                  InputProps={adorn(<LockOutlined sx={adornIcon} />)} />
              </Box>

              <Button id="register-submit" type="submit" fullWidth variant="contained" size="large" disabled={loading}
                sx={{ py: 1.25, mb: 3 }}>
                {loading ? <CircularProgress size={22} color="inherit" /> : 'Gửi đăng ký'}
              </Button>

              <Typography variant="body2" sx={{ textAlign: 'center', color: t.muted, pt: 2.5, borderTop: `1px solid ${t.border}` }}>
                Đã có tài khoản?{' '}
                <Link component={RouterLink} to="/login" underline="hover" sx={{ color: t.primary, fontWeight: 600 }}>
                  Đăng nhập
                </Link>
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
