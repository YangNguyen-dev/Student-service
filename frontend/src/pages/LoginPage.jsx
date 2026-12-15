import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useThemeMode } from '../context/useThemeMode';
import {
  Box, TextField, Button, Typography, Link, Alert,
  InputAdornment, IconButton, CircularProgress, Tooltip,
} from '@mui/material';
import {
  Visibility, VisibilityOff, PersonOutline, LockOutlined,
  LightModeOutlined, DarkModeOutlined, ArrowBackRounded,
} from '@mui/icons-material';
import { useTokens } from '../theme/tokens';
import { AuthBrandPanel, SchoolBrand } from '../components/AuthBrand';

/** Cột trái (desktop): thương hiệu trường, đồng bộ với thanh bên trong hệ thống. */
function BrandPanel() {
  return (
    <AuthBrandPanel heading="Chào mừng bạn trở lại!">
      <Typography sx={{ color: 'inherit', lineHeight: 1.75 }}>
        Học sinh xem bảng điểm, hạnh kiểm và thời khóa biểu theo từng học kỳ.
        Giáo viên nhập điểm, theo dõi lớp chủ nhiệm. Nhà trường điều hành năm học và khóa sổ điểm.
      </Typography>
    </AuthBrandPanel>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toggleTheme } = useThemeMode();
  const t = useTokens();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    setLoading(true);
    try {
      await login(username, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Sai tên đăng nhập hoặc mật khẩu');
    } finally {
      setLoading(false);
    }
  };

  const adornIcon = { color: t.faint, fontSize: 20 };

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
            width: '100%', maxWidth: 480, backgroundColor: t.paper, border: `1px solid ${t.border}`, borderRadius: 4,
            boxShadow: t.isDark ? 'none' : '0 12px 32px rgba(34,66,111,.08)', p: { xs: 2.5, sm: 5 },
          }}>
            {/* Nhận diện trên mobile */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, mb: 4 }}>
              <SchoolBrand />
            </Box>

            <Box sx={{ mb: 3.5, pb: 2, borderBottom: `1px solid ${t.border}` }}>
              <Typography variant="overline" component="div" sx={{ color: t.accent }}>Tài khoản</Typography>
              <Typography variant="h4" component="h1" sx={{ color: t.ink }}>Đăng nhập</Typography>
              <Typography variant="body2" sx={{ color: t.muted, mt: 0.75 }}>
                Dùng tên đăng nhập hoặc mã đăng nhập do nhà trường cấp.
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} noValidate>
              <TextField
                id="login-username" fullWidth label="Tên đăng nhập hoặc mã đăng nhập"
                value={username} onChange={(e) => setUsername(e.target.value)} sx={{ mb: 2.5 }}
                InputProps={{ startAdornment: <InputAdornment position="start"><PersonOutline sx={adornIcon} /></InputAdornment> }}
                autoComplete="username" autoFocus
              />
              <TextField
                id="login-password" fullWidth label="Mật khẩu"
                type={showPassword ? 'text' : 'password'}
                value={password} onChange={(e) => setPassword(e.target.value)} sx={{ mb: 3 }}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><LockOutlined sx={adornIcon} /></InputAdornment>,
                  endAdornment: <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: t.muted }}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>,
                }}
                autoComplete="current-password"
              />
              <Button
                id="login-submit" type="submit" fullWidth variant="contained" size="large" disabled={loading}
                sx={{ py: 1.25, mb: 3 }}>
                {loading ? <CircularProgress size={22} color="inherit" /> : 'Đăng nhập'}
              </Button>
              <Typography variant="body2" sx={{ textAlign: 'center', color: t.muted, pt: 2.5, borderTop: `1px solid ${t.border}` }}>
                Chưa có tài khoản?{' '}
                <Link component={RouterLink} to="/register" underline="hover" sx={{ color: t.primary, fontWeight: 600 }}>
                  Đăng ký ngay
                </Link>
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
