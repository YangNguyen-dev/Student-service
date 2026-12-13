import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  Box, AppBar, Toolbar, Typography, IconButton, Avatar, Tooltip,
  useMediaQuery, useTheme, Button, Drawer, List, ListItem, ListItemButton,
  ListItemText, Divider, Menu, MenuItem as MuiMenuItem, Collapse,
} from '@mui/material';
import {
  MenuRounded, LogoutOutlined, LightModeOutlined, DarkModeOutlined,
  CloseRounded, KeyboardArrowDownRounded, ExpandLessRounded, ExpandMoreRounded,
} from '@mui/icons-material';
import { ROLES, ROLE_LABELS } from '../constants';
import NotificationBell from './NotificationBell';
import { useTokens, FONT_SERIF } from '../theme/tokens';
import { Monogram } from './ui';

const MAST_HEIGHT = 56;
const NAV_HEIGHT = 44;

const NAV_ITEMS = {
  [ROLES.ADMIN]: [
    { label: 'Tổng quan', path: '/dashboard' },
    {
      label: 'Nhân sự',
      children: [
        { label: 'Người dùng', path: '/admin/users' },
        { label: 'Duyệt đăng ký', path: '/admin/registrations' },
        { label: 'Học sinh', path: '/admin/students' },
        { label: 'Giáo viên', path: '/admin/teachers' },
      ],
    },
    {
      label: 'Đào tạo',
      children: [
        { label: 'Lớp học', path: '/admin/classrooms' },
        { label: 'Môn học', path: '/admin/subjects' },
      ],
    },
    {
      label: 'Thời gian',
      children: [
        { label: 'Năm học & Học kỳ', path: '/admin/semesters' },
        { label: 'Thời khóa biểu', path: '/admin/schedules' },
        { label: 'Phòng học', path: '/admin/rooms' },
        { label: 'Duyệt yêu cầu phòng', path: '/admin/room-requests' },
      ],
    },
    { label: 'Đơn nghỉ', path: '/admin/leave-requests' },
    {
      label: 'Thông báo',
      children: [
        { label: 'Thông báo', path: '/admin/announcements' },
        { label: 'Nhắc việc', path: '/admin/reminders' },
        { label: 'Nhật ký thao tác', path: '/admin/audit-logs' },
      ],
    },
    { label: 'Thống kê', path: '/admin/statistics' },
  ],
  [ROLES.TEACHER]: [
    { label: 'Tổng quan', path: '/dashboard' },
    {
      label: 'Lớp học',
      children: [
        { label: 'Lớp chủ nhiệm', path: '/teacher/homeroom' },
        { label: 'Lớp giảng dạy', path: '/teacher/teaching' },
        { label: 'Hạnh kiểm', path: '/teacher/conduct' },
      ],
    },
    {
      label: 'Lịch & phòng',
      children: [
        { label: 'Lịch dạy', path: '/teacher/schedule' },
        { label: 'Phòng học', path: '/teacher/rooms' },
      ],
    },
    { label: 'Đơn nghỉ', path: '/teacher/leave' },
    {
      label: 'Thông báo',
      children: [
        { label: 'Thông báo', path: '/teacher/announcements' },
        { label: 'Nhắc việc', path: '/teacher/reminders' },
      ],
    },
    { label: 'Thống kê', path: '/teacher/statistics' },
    { label: 'Hồ sơ', path: '/teacher/profile' },
  ],
  [ROLES.STUDENT]: [
    { label: 'Tổng quan', path: '/dashboard' },
    { label: 'Bảng điểm', path: '/student/grades' },
    { label: 'Hạnh kiểm', path: '/student/conduct' },
    { label: 'Thời khóa biểu', path: '/student/schedule' },
    { label: 'Đơn nghỉ', path: '/student/leave' },
    { label: 'Hồ sơ', path: '/student/profile' },
  ],
};

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { toggleTheme } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const t = useTokens();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollRef = useRef(null);

  // Dropdown menu (desktop)
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [menuLabel, setMenuLabel] = useState('');

  // Mobile collapse
  const [mobileExpanded, setMobileExpanded] = useState('');

  useEffect(() => { window.scrollTo({ top: 0 }); }, [location.pathname]);

  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS[ROLES.STUDENT];
  const roleLabel = ROLE_LABELS[user?.role] || '';
  const avatarSrc = user?.avatarUrl ? `/api${user.avatarUrl}` : undefined;
  const displayName = user?.fullName || user?.username;
  const headerHeight = isMobile ? MAST_HEIGHT : MAST_HEIGHT + NAV_HEIGHT;

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };

  const isGroupActive = (item) => {
    if (item.path) return location.pathname === item.path;
    if (item.children) return item.children.some((c) => location.pathname === c.path);
    return false;
  };

  const handleOpenMenu = (event, item) => {
    setMenuAnchor(event.currentTarget);
    setMenuItems(item.children);
    setMenuLabel(item.label);
  };
  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setMenuItems([]);
    setMenuLabel('');
  };
  const handleMenuItemClick = (path) => {
    navigate(path);
    handleCloseMenu();
  };

  const goProfile = () => {
    const p = user?.role === ROLES.TEACHER ? '/teacher/profile'
      : user?.role === ROLES.STUDENT ? '/student/profile' : '/dashboard';
    navigate(p);
  };

  const iconBtnSx = { color: t.muted, width: 34, height: 34, '&:hover': { color: t.ink, backgroundColor: t.subtle } };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: t.bg }}>

      {/* ═══ HEADER ═══ */}
      <AppBar position="fixed" elevation={0} sx={{ backgroundColor: t.paper, color: t.ink, zIndex: 1200 }}>
        {/* Masthead */}
        <Toolbar disableGutters sx={{
          minHeight: `${MAST_HEIGHT}px !important`, height: MAST_HEIGHT, px: { xs: 2, md: 4 }, gap: 1.5,
          borderBottom: `1px solid ${t.border}`,
        }}>
          <Box onClick={() => navigate('/dashboard')} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer', minWidth: 0 }}>
            <Monogram />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontFamily: FONT_SERIF, fontWeight: 600, fontSize: '1.05rem', lineHeight: 1.15, color: t.ink, whiteSpace: 'nowrap' }}>
                Quản lý Học tập
              </Typography>
              {!isMobile && (
                <Typography sx={{ fontSize: '0.7rem', color: t.faint, lineHeight: 1.2, letterSpacing: '0.02em' }}>
                  Sổ điểm · Thời khóa biểu · Hồ sơ học sinh
                </Typography>
              )}
            </Box>
          </Box>

          <Box sx={{ flex: 1 }} />

          <NotificationBell color={t.muted} />

          <Tooltip title={t.isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
            <IconButton onClick={toggleTheme} size="small" sx={iconBtnSx}>
              {t.isDark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
            </IconButton>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ my: 1.5, mx: 0.5 }} />

          <Box onClick={goProfile} sx={{
            display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer',
            px: 0.75, py: 0.5, borderRadius: 1, '&:hover': { backgroundColor: t.subtle },
          }}>
            <Avatar src={avatarSrc} sx={{
              width: 30, height: 30, fontSize: 14,
              backgroundColor: avatarSrc ? 'transparent' : t.primarySoft, color: t.primary,
            }}>
              {!avatarSrc && (displayName?.charAt(0)?.toUpperCase() || 'U')}
            </Avatar>
            {!isMobile && (
              <Box sx={{ lineHeight: 1 }}>
                <Typography sx={{ color: t.ink, fontWeight: 600, fontSize: '0.8rem', lineHeight: 1.25 }}>{displayName}</Typography>
                <Typography sx={{ color: t.faint, fontSize: '0.68rem', lineHeight: 1.25 }}>{roleLabel}</Typography>
              </Box>
            )}
          </Box>

          {!isMobile && (
            <Tooltip title="Đăng xuất">
              <IconButton onClick={handleLogout} size="small" sx={{ ...iconBtnSx, '&:hover': { color: t.error, backgroundColor: t.errorSoft } }}>
                <LogoutOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          {isMobile && (
            <IconButton onClick={() => setMobileOpen(true)} size="small" sx={{ color: t.ink }} aria-label="Mở menu">
              <MenuRounded />
            </IconButton>
          )}
        </Toolbar>

        {/* Navigation row */}
        {!isMobile && (
          <Box component="nav" sx={{
            height: NAV_HEIGHT, display: 'flex', alignItems: 'stretch', gap: 0.5,
            px: { md: 3 }, borderBottom: `1px solid ${t.border}`, backgroundColor: t.paper,
          }}>
            {navItems.map((item) => {
              const isActive = isGroupActive(item);
              const hasChildren = !!item.children;
              const isMenuOpen = menuLabel === item.label && Boolean(menuAnchor);
              return (
                <Button
                  key={item.label}
                  onClick={(e) => (hasChildren ? handleOpenMenu(e, item) : navigate(item.path))}
                  endIcon={hasChildren ? (
                    <KeyboardArrowDownRounded sx={{ transform: isMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                  ) : undefined}
                  sx={{
                    color: isActive ? t.primary : t.muted,
                    fontWeight: isActive ? 700 : 500,
                    fontSize: '0.85rem',
                    borderRadius: 0,
                    px: 1.5, minWidth: 'auto',
                    borderBottom: `2px solid ${isActive ? t.primary : 'transparent'}`,
                    marginBottom: '-1px',
                    '&:hover': { backgroundColor: 'transparent', color: t.ink, borderBottomColor: isActive ? t.primary : t.border },
                    '& .MuiButton-endIcon': { ml: 0.25, '& .MuiSvgIcon-root': { fontSize: 18 } },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}
          </Box>
        )}
      </AppBar>

      {/* ═══ DESKTOP DROPDOWN ═══ */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
        slotProps={{ paper: { sx: { mt: 0.25, minWidth: 210 } } }}
      >
        {menuItems.map((child) => {
          const isChildActive = location.pathname === child.path;
          return (
            <MuiMenuItem
              key={child.path}
              onClick={() => handleMenuItemClick(child.path)}
              sx={{
                py: 1, px: 2, fontSize: '0.875rem',
                fontWeight: isChildActive ? 700 : 500,
                color: isChildActive ? t.primary : t.ink,
                borderLeft: `2px solid ${isChildActive ? t.primary : 'transparent'}`,
              }}
            >
              {child.label}
            </MuiMenuItem>
          );
        })}
      </Menu>

      {/* ═══ MOBILE DRAWER ═══ */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ '& .MuiDrawer-paper': { width: 280, backgroundColor: t.paper, borderLeft: `1px solid ${t.border}` } }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography sx={{ fontFamily: FONT_SERIF, fontWeight: 600, color: t.ink }}>{displayName}</Typography>
            <Typography variant="caption" sx={{ color: t.faint }}>{roleLabel}</Typography>
          </Box>
          <IconButton onClick={() => setMobileOpen(false)} sx={{ color: t.muted }} aria-label="Đóng menu">
            <CloseRounded />
          </IconButton>
        </Box>
        <Divider />
        <List sx={{ py: 1 }}>
          {navItems.map((item) => {
            const hasChildren = !!item.children;
            const isActive = isGroupActive(item);
            const isExpanded = mobileExpanded === item.label;
            const rowSx = (active) => ({
              py: 1, px: 2.5,
              borderLeft: `3px solid ${active ? t.primary : 'transparent'}`,
              '&:hover': { backgroundColor: t.subtle },
            });
            const textProps = (active, small) => ({
              fontSize: small ? '0.85rem' : '0.9rem',
              fontWeight: active ? 700 : 500,
              color: active ? t.primary : t.ink,
            });

            if (hasChildren) {
              return (
                <Box key={item.label}>
                  <ListItem disablePadding>
                    <ListItemButton onClick={() => setMobileExpanded(isExpanded ? '' : item.label)} sx={rowSx(isActive)}>
                      <ListItemText primary={item.label} primaryTypographyProps={textProps(isActive)} />
                      {isExpanded ? <ExpandLessRounded sx={{ color: t.faint, fontSize: 20 }} /> : <ExpandMoreRounded sx={{ color: t.faint, fontSize: 20 }} />}
                    </ListItemButton>
                  </ListItem>
                  <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                    <List component="div" disablePadding>
                      {item.children.map((child) => {
                        const isChildActive = location.pathname === child.path;
                        return (
                          <ListItem key={child.path} disablePadding>
                            <ListItemButton onClick={() => { navigate(child.path); setMobileOpen(false); }} sx={{ ...rowSx(isChildActive), pl: 4.5 }}>
                              <ListItemText primary={child.label} primaryTypographyProps={textProps(isChildActive, true)} />
                            </ListItemButton>
                          </ListItem>
                        );
                      })}
                    </List>
                  </Collapse>
                </Box>
              );
            }

            return (
              <ListItem key={item.path} disablePadding>
                <ListItemButton onClick={() => { navigate(item.path); setMobileOpen(false); }} sx={rowSx(isActive)}>
                  <ListItemText primary={item.label} primaryTypographyProps={textProps(isActive)} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        <Divider />
        <ListItemButton onClick={handleLogout} sx={{ py: 1.25, px: 2.5, gap: 1.5, color: t.error }}>
          <LogoutOutlined fontSize="small" />
          <ListItemText primary="Đăng xuất" primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }} />
        </ListItemButton>
      </Drawer>

      {/* ═══ MAIN CONTENT ═══ */}
      <Box ref={scrollRef} id="main-scroll-container" sx={{ pt: `${headerHeight}px`, minHeight: '100vh' }}>
        <Box id="main-content" component="main" key={location.pathname} className="page-enter"
          sx={{ px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 }, maxWidth: 1360, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
