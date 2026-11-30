import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  Box, AppBar, Toolbar, Typography, IconButton, Avatar, Tooltip,
  useMediaQuery, useTheme, Button, Drawer, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Divider, Menu, MenuItem as MuiMenuItem, Collapse,
} from '@mui/material';
import {
  MenuRounded, DashboardRounded, PeopleRounded, SchoolRounded, PersonRounded,
  ClassRounded, BookRounded, GradeRounded, ScheduleRounded, LogoutRounded,
  AdminPanelSettingsRounded, HomeRounded, LightModeRounded, DarkModeRounded,
  TrendingUpRounded, CloseRounded, CalendarMonthRounded,
  KeyboardArrowDownRounded, GroupRounded, AccountBalanceRounded,
  ExpandLessRounded, ExpandMoreRounded,
} from '@mui/icons-material';
import { ROLES } from '../constants';

const HEADER_HEIGHT = 64;

const ROLE_CONFIG = {
  [ROLES.ADMIN]: { label: 'Admin', color: '#FF6584', icon: <AdminPanelSettingsRounded />, gradient: 'linear-gradient(135deg, #FF6584, #FF8FA3)' },
  [ROLES.TEACHER]: { label: 'Giáo viên', color: '#10B981', icon: <PersonRounded />, gradient: 'linear-gradient(135deg, #10B981, #34D399)' },
  [ROLES.STUDENT]: { label: 'Học sinh', color: '#6C63FF', icon: <SchoolRounded />, gradient: 'linear-gradient(135deg, #6C63FF, #9D97FF)' },
};

const NAV_ITEMS = {
  [ROLES.ADMIN]: [
    { label: 'Tổng quan', icon: <DashboardRounded />, path: '/dashboard' },
    {
      label: 'Nhân sự', icon: <GroupRounded />,
      children: [
        { label: 'Người dùng', icon: <PeopleRounded />, path: '/admin/users' },
        { label: 'Học sinh', icon: <SchoolRounded />, path: '/admin/students' },
        { label: 'Giáo viên', icon: <PersonRounded />, path: '/admin/teachers' },
      ],
    },
    {
      label: 'Đào tạo', icon: <AccountBalanceRounded />,
      children: [
        { label: 'Lớp học', icon: <ClassRounded />, path: '/admin/classrooms' },
        { label: 'Môn học', icon: <BookRounded />, path: '/admin/subjects' },
      ],
    },
    {
      label: 'Thời gian', icon: <CalendarMonthRounded />,
      children: [
        { label: 'Năm học & Học kỳ', icon: <CalendarMonthRounded />, path: '/admin/semesters' },
        { label: 'Thời khóa biểu', icon: <ScheduleRounded />, path: '/admin/schedules' },
      ],
    },
    { label: 'Thống kê', icon: <TrendingUpRounded />, path: '/admin/statistics' },
  ],
  [ROLES.TEACHER]: [
    { label: 'Tổng quan', icon: <DashboardRounded />, path: '/dashboard' },
    { label: 'Hồ sơ cá nhân', icon: <PersonRounded />, path: '/teacher/profile' },
    { label: 'Lớp chủ nhiệm', icon: <HomeRounded />, path: '/teacher/homeroom' },
    { label: 'Lớp dạy học', icon: <ClassRounded />, path: '/teacher/teaching' },
    { label: 'Lịch dạy', icon: <ScheduleRounded />, path: '/teacher/schedule' },
    { label: 'Thống kê', icon: <TrendingUpRounded />, path: '/teacher/statistics' },
  ],
  [ROLES.STUDENT]: [
    { label: 'Tổng quan', icon: <DashboardRounded />, path: '/dashboard' },
    { label: 'Hồ sơ cá nhân', icon: <PersonRounded />, path: '/student/profile' },
    { label: 'Bảng điểm', icon: <GradeRounded />, path: '/student/grades' },
    { label: 'Thời khóa biểu', icon: <ScheduleRounded />, path: '/student/schedule' },
  ],
};

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { mode, toggleTheme } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollRef = useRef(null);
  const isDark = mode === 'dark';

  // Dropdown menu state (desktop)
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [menuLabel, setMenuLabel] = useState('');

  // Mobile collapse state
  const [mobileExpanded, setMobileExpanded] = useState('');

  useEffect(() => { scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); }, [location.pathname]);

  const roleConfig = ROLE_CONFIG[user?.role] || ROLE_CONFIG.STUDENT;
  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS.STUDENT;
  const avatarSrc = user?.avatarUrl ? `/api${user.avatarUrl}` : undefined;

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };

  // Check if any child path is active
  const isGroupActive = (item) => {
    if (item.path) return location.pathname === item.path;
    if (item.children) return item.children.some(c => location.pathname === c.path);
    return false;
  };

  // Desktop dropdown handlers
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

  const headerBg = isDark ? 'rgba(15,17,23,0.95)' : 'rgba(255,255,255,0.92)';
  const textPrimary = isDark ? '#E8EAED' : '#1A1A2E';
  const textSecondary = isDark ? '#9AA0B4' : '#6B7280';
  const dividerColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const mainBg = isDark ? '#0F1117' : '#F0F2F5';

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: mainBg, transition: 'background-color 0.3s ease' }}>

      {/* ═══ TOP HEADER / NAVBAR ═══ */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          background: headerBg,
          backdropFilter: 'blur(20px)',
          borderBottom: `1px solid ${dividerColor}`,
          zIndex: 1200,
        }}
      >
        <Toolbar sx={{ height: HEADER_HEIGHT, px: { xs: 1.5, md: 3 }, gap: 1 }}>

          {/* Logo */}
          <Box
            onClick={() => navigate('/dashboard')}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', mr: 1,
              '&:hover .logo-box': { transform: 'scale(1.08)' },
            }}
          >
            <Box className="logo-box" sx={{
              width: 36, height: 36, borderRadius: 2, flexShrink: 0,
              background: 'linear-gradient(135deg, #6C63FF, #FF6584)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 3px 12px rgba(108,99,255,0.3)',
              transition: 'transform 0.3s ease',
            }}>
              <SchoolRounded sx={{ fontSize: 18, color: '#fff' }} />
            </Box>
            {!isMobile && (
              <Typography variant="subtitle1" sx={{ color: textPrimary, fontWeight: 800, letterSpacing: '-0.01em' }}>
                QLHT
              </Typography>
            )}
          </Box>

          {/* Desktop Nav Items */}
          {!isMobile && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, flex: 1 }}>
              {navItems.map((item) => {
                const isActive = isGroupActive(item);
                const hasChildren = !!item.children;
                const isMenuOpen = menuLabel === item.label && Boolean(menuAnchor);

                return (
                  <Button
                    key={item.label}
                    onClick={(e) => hasChildren ? handleOpenMenu(e, item) : navigate(item.path)}
                    startIcon={item.icon}
                    endIcon={hasChildren ? <KeyboardArrowDownRounded sx={{
                      fontSize: '16px !important',
                      transition: 'transform 0.2s',
                      transform: isMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    }} /> : undefined}
                    size="small"
                    sx={{
                      color: isActive ? roleConfig.color : textSecondary,
                      fontWeight: isActive ? 700 : 500,
                      fontSize: '0.8rem',
                      textTransform: 'none',
                      borderRadius: 2,
                      px: 1.5, py: 0.8,
                      minWidth: 'auto',
                      position: 'relative',
                      backgroundColor: isActive ? `${roleConfig.color}10` : 'transparent',
                      transition: 'all 0.2s ease',
                      '&::after': isActive ? {
                        content: '""', position: 'absolute', bottom: -1, left: '20%', right: '20%',
                        height: 2, borderRadius: 1,
                        background: roleConfig.color,
                      } : {},
                      '&:hover': {
                        backgroundColor: isActive ? `${roleConfig.color}15` : isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                        color: isActive ? roleConfig.color : textPrimary,
                      },
                      '& .MuiButton-startIcon': {
                        mr: 0.5,
                        '& .MuiSvgIcon-root': { fontSize: 18 },
                      },
                      '& .MuiButton-endIcon': {
                        ml: 0.2,
                        '& .MuiSvgIcon-root': { fontSize: 16 },
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Box>
          )}

          {/* Spacer on mobile */}
          {isMobile && <Box sx={{ flex: 1 }} />}

          {/* Right side: theme toggle + user + logout */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title={isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
              <IconButton onClick={toggleTheme} size="small"
                sx={{
                  color: isDark ? '#FFC107' : '#6C63FF', width: 34, height: 34,
                  transition: 'all 0.3s ease',
                  '&:hover': { transform: 'rotate(30deg)' },
                }}>
                {isDark ? <LightModeRounded fontSize="small" /> : <DarkModeRounded fontSize="small" />}
              </IconButton>
            </Tooltip>

            <Divider orientation="vertical" flexItem sx={{ borderColor: dividerColor, mx: 0.5, my: 1.5 }} />

            {/* User info */}
            <Box
              onClick={() => {
                const p = user?.role === ROLES.TEACHER ? '/teacher/profile' : user?.role === ROLES.STUDENT ? '/student/profile' : '/dashboard';
                navigate(p);
              }}
              sx={{
                display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer',
                px: 1, py: 0.5, borderRadius: 2, transition: 'all 0.2s',
                '&:hover': { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' },
              }}
            >
              <Avatar src={avatarSrc}
                sx={{
                  width: 30, height: 30, background: avatarSrc ? 'transparent' : roleConfig.gradient,
                  color: '#fff', fontSize: 13, fontWeight: 700,
                }}>
                {!avatarSrc && ((user?.fullName || user?.username)?.charAt(0)?.toUpperCase() || 'U')}
              </Avatar>
              {!isMobile && (
                <Box>
                  <Typography variant="body2" sx={{ color: textPrimary, fontWeight: 600, lineHeight: 1.2, fontSize: '0.8rem' }}>
                    {user?.fullName || user?.username}
                  </Typography>
                  <Typography variant="caption" sx={{ color: roleConfig.color, fontWeight: 600, fontSize: '0.65rem' }}>
                    {roleConfig.label}
                  </Typography>
                </Box>
              )}
            </Box>

            <Tooltip title="Đăng xuất">
              <IconButton onClick={handleLogout} size="small"
                sx={{
                  color: textSecondary, width: 34, height: 34,
                  '&:hover': { color: '#EF4444', backgroundColor: 'rgba(239,68,68,0.08)' },
                }}>
                <LogoutRounded fontSize="small" />
              </IconButton>
            </Tooltip>

            {/* Mobile hamburger */}
            {isMobile && (
              <IconButton onClick={() => setMobileOpen(true)} size="small"
                sx={{ color: textPrimary, ml: 0.5 }}>
                <MenuRounded />
              </IconButton>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* ═══ DESKTOP DROPDOWN MENU ═══ */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
        slotProps={{
          paper: {
            elevation: 8,
            sx: {
              mt: 0.5,
              minWidth: 200,
              borderRadius: 2.5,
              background: isDark ? '#1E2132' : '#fff',
              border: `1px solid ${dividerColor}`,
              boxShadow: isDark
                ? '0 8px 32px rgba(0,0,0,0.5)'
                : '0 8px 32px rgba(0,0,0,0.12)',
              overflow: 'visible',
              '&::before': {
                content: '""', display: 'block', position: 'absolute',
                top: 0, left: 20, width: 10, height: 10,
                bgcolor: isDark ? '#1E2132' : '#fff',
                transform: 'translateY(-50%) rotate(45deg)',
                borderLeft: `1px solid ${dividerColor}`,
                borderTop: `1px solid ${dividerColor}`,
                zIndex: 0,
              },
            },
          },
        }}
      >
        {menuItems.map((child) => {
          const isChildActive = location.pathname === child.path;
          return (
            <MuiMenuItem
              key={child.path}
              onClick={() => handleMenuItemClick(child.path)}
              sx={{
                py: 1.2, px: 2, mx: 0.8, my: 0.3,
                borderRadius: 1.5,
                gap: 1.5,
                backgroundColor: isChildActive ? `${roleConfig.color}12` : 'transparent',
                '&:hover': {
                  backgroundColor: isChildActive ? `${roleConfig.color}18` : isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                },
                transition: 'all 0.15s ease',
              }}
            >
              <Box sx={{ color: isChildActive ? roleConfig.color : textSecondary, display: 'flex', alignItems: 'center' }}>
                {child.icon}
              </Box>
              <Typography sx={{
                fontSize: '0.85rem',
                fontWeight: isChildActive ? 700 : 500,
                color: isChildActive ? roleConfig.color : textPrimary,
              }}>
                {child.label}
              </Typography>
              {isChildActive && (
                <Box sx={{
                  width: 6, height: 6, borderRadius: '50%',
                  backgroundColor: roleConfig.color,
                  ml: 'auto',
                }} />
              )}
            </MuiMenuItem>
          );
        })}
      </Menu>

      {/* ═══ MOBILE DRAWER ═══ */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{
          '& .MuiDrawer-paper': {
            width: 280, background: isDark ? '#1A1D2E' : '#fff',
            border: 'none',
          },
        }}
      >
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: textPrimary }}>Menu</Typography>
          <IconButton onClick={() => setMobileOpen(false)} sx={{ color: textSecondary }}>
            <CloseRounded />
          </IconButton>
        </Box>
        <Divider sx={{ borderColor: dividerColor }} />
        <List sx={{ px: 1, py: 1 }}>
          {navItems.map((item) => {
            const hasChildren = !!item.children;
            const isActive = isGroupActive(item);
            const isExpanded = mobileExpanded === item.label;

            if (hasChildren) {
              return (
                <Box key={item.label}>
                  <ListItem disablePadding sx={{ mb: 0.3 }}>
                    <ListItemButton
                      onClick={() => setMobileExpanded(isExpanded ? '' : item.label)}
                      sx={{
                        borderRadius: 2, py: 1,
                        backgroundColor: isActive ? `${roleConfig.color}12` : 'transparent',
                        '&:hover': { backgroundColor: isActive ? `${roleConfig.color}18` : isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 36, color: isActive ? roleConfig.color : textSecondary }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{
                          fontSize: '0.85rem', fontWeight: isActive ? 700 : 500,
                          color: isActive ? textPrimary : textSecondary,
                        }}
                      />
                      {isExpanded ? <ExpandLessRounded sx={{ color: textSecondary, fontSize: 20 }} /> : <ExpandMoreRounded sx={{ color: textSecondary, fontSize: 20 }} />}
                    </ListItemButton>
                  </ListItem>
                  <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                    <List component="div" disablePadding>
                      {item.children.map((child) => {
                        const isChildActive = location.pathname === child.path;
                        return (
                          <ListItem key={child.path} disablePadding sx={{ mb: 0.2 }}>
                            <ListItemButton
                              onClick={() => { navigate(child.path); setMobileOpen(false); }}
                              sx={{
                                borderRadius: 2, py: 0.8, pl: 5,
                                backgroundColor: isChildActive ? `${roleConfig.color}12` : 'transparent',
                                '&:hover': { backgroundColor: isChildActive ? `${roleConfig.color}18` : isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' },
                              }}
                            >
                              <ListItemIcon sx={{ minWidth: 30, color: isChildActive ? roleConfig.color : textSecondary }}>
                                {child.icon}
                              </ListItemIcon>
                              <ListItemText
                                primary={child.label}
                                primaryTypographyProps={{
                                  fontSize: '0.8rem', fontWeight: isChildActive ? 700 : 500,
                                  color: isChildActive ? textPrimary : textSecondary,
                                }}
                              />
                              {isChildActive && (
                                <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: roleConfig.color }} />
                              )}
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
              <ListItem key={item.path} disablePadding sx={{ mb: 0.3 }}>
                <ListItemButton
                  onClick={() => { navigate(item.path); setMobileOpen(false); }}
                  sx={{
                    borderRadius: 2, py: 1,
                    backgroundColor: isActive ? `${roleConfig.color}12` : 'transparent',
                    '&:hover': { backgroundColor: isActive ? `${roleConfig.color}18` : isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: isActive ? roleConfig.color : textSecondary }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.85rem', fontWeight: isActive ? 700 : 500,
                      color: isActive ? textPrimary : textSecondary,
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        <Divider sx={{ borderColor: dividerColor }} />
        <Box sx={{ p: 1 }}>
          <ListItemButton onClick={handleLogout} sx={{
            borderRadius: 2,
            '&:hover': { backgroundColor: 'rgba(239,68,68,0.08)' },
          }}>
            <ListItemIcon sx={{ minWidth: 36, color: textSecondary }}>
              <LogoutRounded />
            </ListItemIcon>
            <ListItemText primary="Đăng xuất"
              primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 500, color: textSecondary }} />
          </ListItemButton>
        </Box>
      </Drawer>

      {/* ═══ MAIN CONTENT ═══ */}
      <Box
        ref={scrollRef}
        id="main-scroll-container"
        sx={{
          pt: `${HEADER_HEIGHT}px`,
          minHeight: '100vh',
          background: mainBg,
          transition: 'background 0.3s ease',
        }}
      >
        <Box id="main-content" component="main" sx={{ p: { xs: 2, md: 3 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

