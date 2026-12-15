import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/useAuth';
import { useThemeMode } from '../context/useThemeMode';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  Box, AppBar, Toolbar, Typography, IconButton, Avatar, Tooltip, Autocomplete, TextField,
  useMediaQuery, useTheme, Drawer, List, ListItem, ListItemButton, Badge,
  ListItemText, Divider, Collapse,
} from '@mui/material';
import {
  MenuRounded, LogoutOutlined, LightModeOutlined, DarkModeOutlined,
  CloseRounded, ExpandLessRounded, ExpandMoreRounded,
  SearchRounded, HomeRounded, MenuBookRounded, GradeRounded, CalendarMonthRounded,
  CampaignRounded, PersonRounded, GroupsRounded, BarChartRounded,
  ChevronLeftRounded, ChevronRightRounded,
} from '@mui/icons-material';
import { ROLES, ROLE_LABELS } from '../constants';
import NotificationBell from './NotificationBell';
import { notificationService, NOTIFICATIONS_CHANGED_EVENT } from '../services/notificationService';
import { useTokens } from '../theme/tokens';
import { Monogram } from './ui';

const MAST_HEIGHT = 64;
const SIDEBAR_WIDTH = 232;
const SIDEBAR_COLLAPSED_WIDTH = 72;

const NAV_ITEMS = {
  [ROLES.ADMIN]: [
    { label: 'Tổng quan', path: '/dashboard' },
    { label: 'Hộp thư', path: '/notifications' },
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
    { label: 'Hộp thư', path: '/notifications' },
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
    { label: 'Trang chủ', path: '/dashboard' },
    { label: 'Điểm số', path: '/student/grades' },
    { label: 'Thời khóa biểu', path: '/student/schedule' },
    { label: 'Hộp thư', path: '/notifications' },
    { label: 'Cá nhân', path: '/student/profile' },
    { label: 'Đơn nghỉ', path: '/student/leave' },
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('sidebar-collapsed') === 'true',
  );
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const scrollRef = useRef(null);

  const [searchValue, setSearchValue] = useState(null);
  const [navExpansion, setNavExpansion] = useState({ path: location.pathname, label: undefined });

  useEffect(() => { window.scrollTo({ top: 0 }); }, [location.pathname]);
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);
  useEffect(() => {
    const refreshUnread = async () => {
      try {
        setUnreadNotifications(await notificationService.unreadCount());
      } catch { /* The bell keeps its own refresh and retry cycle. */ }
    };
    refreshUnread();
    const timer = setInterval(refreshUnread, 30000);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshUnread);
    window.addEventListener('focus', refreshUnread);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshUnread);
      window.removeEventListener('focus', refreshUnread);
    };
  }, []);

  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS[ROLES.STUDENT];
  const sidebarWidth = sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;
  const currentExpanded = navExpansion.path === location.pathname ? navExpansion.label : undefined;
  const toggleNavGroup = (label, expanded) => {
    setNavExpansion({ path: location.pathname, label: expanded ? '' : label });
  };

  const roleLabel = ROLE_LABELS[user?.role] || '';
  const avatarSrc = user?.avatarUrl ? `/api${user.avatarUrl}` : undefined;
  const displayName = user?.fullName || user?.username;
  const headerHeight = MAST_HEIGHT;
  const searchOptions = navItems.flatMap((item) => item.children || [item])
    .filter((item) => item.path)
    .map((item) => ({ label: item.label, path: item.path }));

  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };

  const isGroupActive = (item) => {
    if (item.path) return location.pathname === item.path;
    if (item.children) return item.children.some((c) => location.pathname === c.path);
    return false;
  };

  const goProfile = () => {
    const p = user?.role === ROLES.TEACHER ? '/teacher/profile'
      : user?.role === ROLES.STUDENT ? '/student/profile' : '/dashboard';
    navigate(p);
  };

  const iconBtnSx = { color: t.muted, width: 38, height: 38, '&:hover': { color: t.ink, backgroundColor: t.subtle } };

  return (
    <Box sx={{
      minHeight: '100vh', backgroundColor: t.bg,
      backgroundImage: t.isDark
        ? 'radial-gradient(ellipse at 86% 0%, rgba(73,132,215,.1), transparent 34rem)'
        : 'radial-gradient(ellipse at 86% 0%, rgba(73,132,215,.09), transparent 34rem)',
    }}>

      {/* ═══ HEADER ═══ */}
      {!isMobile && (
        <Box component="aside" sx={{
        position: 'fixed', inset: '0 auto 0 0', width: sidebarWidth, zIndex: 1201,
          display: 'flex', flexDirection: 'column', px: 1.5, py: 2.25,
          color: '#fff', background: 'linear-gradient(180deg, #1d3e72 0%, #172e55 52%, #142849 100%)',
          borderRight: '1px solid rgba(255,255,255,.08)',
          boxShadow: '8px 0 28px rgba(20,40,73,.08)',
        overflow: 'hidden', transition: 'width .22s ease',
        }}>
          <Box onClick={() => navigate('/dashboard')} sx={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
          px: 0.5, mb: sidebarCollapsed ? 2 : 3.25, cursor: 'pointer',
          }}>
            <Box sx={{
            p: sidebarCollapsed ? 0.55 : 1, mb: sidebarCollapsed ? 0 : 1.1,
            borderRadius: 3, backgroundColor: 'rgba(255,255,255,.1)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
            }}>
            <Monogram inverse size={sidebarCollapsed ? 38 : 52} />
            </Box>
          {!sidebarCollapsed && <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, fontSize: '0.94rem', lineHeight: 1.3, color: '#fff', letterSpacing: '-.01em' }}>
                Quản lý Học tập
              </Typography>
              <Typography sx={{ fontSize: '0.66rem', color: 'rgba(255,255,255,.66)' }}>
                Tri thức · Ước mơ · Tương lai
              </Typography>
          </Box>}
          </Box>

          <List component="nav" aria-label="Điều hướng chính" sx={{ p: 0, display: 'grid', alignContent: 'start', gap: 0.6, flex: 1, overflowY: 'auto' }}>
            {navItems.map((item) => {
              const active = isGroupActive(item);
              const expanded = currentExpanded === undefined ? active : currentExpanded === item.label;
              const icon = item.path === '/dashboard' ? <HomeRounded />
                : item.path === '/notifications' ? <CampaignRounded />
                : item.label === 'Bảng điểm' || item.label === 'Điểm số' ? <GradeRounded />
                  : item.label === 'Thời khóa biểu' || item.label === 'Lịch & phòng' || item.label === 'Thời gian' ? <CalendarMonthRounded />
                    : item.label === 'Thông báo' ? <CampaignRounded />
                      : item.label === 'Hồ sơ' || item.label === 'Cá nhân' ? <PersonRounded />
                        : item.label === 'Nhân sự' || item.label === 'Lớp học' || item.label === 'Hoạt động' ? <GroupsRounded />
                          : item.label === 'Đào tạo' ? <MenuBookRounded />
                            : <BarChartRounded />;
              const buttonSx = {
                minHeight: 44, borderRadius: 1.5, px: sidebarCollapsed ? 0 : 1.25,
                justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                color: active ? '#fff' : 'rgba(255,255,255,.76)',
                transition: 'background .18s ease, color .18s ease, transform .18s ease',
                '&:hover': { backgroundColor: 'rgba(255,255,255,.1)', color: '#fff' },
                ...(active ? {
                  background: 'linear-gradient(110deg, #3c72bd 0%, #315b9b 100%)',
                  boxShadow: '0 5px 15px rgba(8,24,51,.24)',
                  '&:hover': { background: 'linear-gradient(110deg, #3c72bd 0%, #315b9b 100%)' },
                } : {}),
                '& .MuiListItemIcon-root': { minWidth: 36, color: 'inherit' },
              };

              return (
                <Box key={item.label}>
                  <ListItem disablePadding>
                    <Tooltip title={sidebarCollapsed ? item.label : ''} placement="right" disableHoverListener={!sidebarCollapsed}>
                      <ListItemButton
                        onClick={() => {
                          if (!item.children) navigate(item.path);
                          else if (sidebarCollapsed) {
                            setSidebarCollapsed(false);
                            setNavExpansion({ path: location.pathname, label: item.label });
                          } else toggleNavGroup(item.label, expanded);
                        }}
                        aria-label={sidebarCollapsed ? item.label : undefined}
                        sx={buttonSx}
                      >
                        <Box sx={{
                          display: 'flex', mr: sidebarCollapsed ? 0 : 1.25,
                          '& .MuiSvgIcon-root': { fontSize: 21 },
                        }}>{sidebarCollapsed && item.path === '/notifications'
                          ? <Badge badgeContent={unreadNotifications} color="error" max={99}>{icon}</Badge>
                          : icon}</Box>
                        {!sidebarCollapsed && (
                          <ListItemText
                            primary={item.path === '/notifications' && unreadNotifications > 0 ? (
                              <Box component="span" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                <Box component="span">{item.label}</Box>
                                <Box component="span" sx={{
                                  minWidth: 18, height: 18, px: 0.5, borderRadius: 9,
                                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                  color: '#fff', backgroundColor: '#d32f2f', fontSize: '0.68rem', fontWeight: 700,
                                }}>{Math.min(unreadNotifications, 99)}</Box>
                              </Box>
                            ) : item.label}
                            primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: active ? 700 : 500 }}
                          />
                        )}
                        {item.children && !sidebarCollapsed && (expanded
                          ? <ExpandLessRounded sx={{ fontSize: 18 }} />
                          : <ExpandMoreRounded sx={{ fontSize: 18 }} />)}
                      </ListItemButton>
                    </Tooltip>
                  </ListItem>
                  {item.children && !sidebarCollapsed && (
                    <Collapse in={expanded} timeout="auto" unmountOnExit>
                      <List disablePadding>
                        {item.children.map((child) => {
                          const childActive = location.pathname === child.path;
                          return (
                            <ListItem key={child.path} disablePadding>
                              <ListItemButton onClick={() => navigate(child.path)} sx={{
                                minHeight: 38, pl: 5.5, pr: 1, borderRadius: 1.5,
                                color: childActive ? '#fff' : 'rgba(255,255,255,.68)',
                                backgroundColor: childActive ? 'rgba(255,255,255,.13)' : 'transparent',
                                '&:hover': { backgroundColor: 'rgba(255,255,255,.1)' },
                              }}>
                                <ListItemText primary={child.label} primaryTypographyProps={{ fontSize: '0.78rem', fontWeight: childActive ? 700 : 400 }} />
                              </ListItemButton>
                            </ListItem>
                          );
                        })}
                      </List>
                    </Collapse>
                  )}
                </Box>
              );
            })}
          </List>
          <Box sx={{
            px: sidebarCollapsed ? 0 : 1, pt: 1.5, mt: 1.5,
            borderTop: '1px solid rgba(255,255,255,.16)',
            display: 'flex', alignItems: 'center',
            justifyContent: sidebarCollapsed ? 'center' : 'space-between',
          }}>
            {!sidebarCollapsed && (
              <Typography sx={{ color: 'rgba(255,255,255,.78)', fontSize: '0.7rem', fontStyle: 'italic', lineHeight: 1.5 }}>
                Cùng nhau vươn tới tương lai!
              </Typography>
            )}
            <Tooltip title={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'} placement="right">
              <IconButton
                onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
                aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                sx={{ color: 'rgba(255,255,255,.85)', '&:hover': { backgroundColor: 'rgba(255,255,255,.12)' } }}
              >
                {sidebarCollapsed ? <ChevronRightRounded /> : <ChevronLeftRounded />}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      )}

      <AppBar position="fixed" elevation={0} sx={{
        backgroundColor: t.isDark ? 'rgba(25,37,58,.92)' : 'rgba(255,255,255,.92)',
        color: t.ink, zIndex: 1200, backdropFilter: 'blur(14px)',
        borderBottom: `1px solid ${t.border}`,
        boxShadow: t.isDark ? '0 5px 20px rgba(0,0,0,.14)' : '0 5px 20px rgba(30,58,98,.055)',
        ml: { md: `${sidebarWidth}px` }, width: { md: `calc(100% - ${sidebarWidth}px)` },
      }}>
        {/* Masthead */}
        <Toolbar disableGutters sx={{
          minHeight: `${MAST_HEIGHT}px !important`, height: MAST_HEIGHT, px: { xs: 2, md: 3 }, gap: 1.5,
          borderBottom: 'none',
        }}>
          {isMobile && <Box onClick={() => navigate('/dashboard')} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer', minWidth: 0 }}>
            <Monogram />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, fontSize: '1.05rem', lineHeight: 1.15, color: t.ink, whiteSpace: 'nowrap' }}>
                Quản lý Học tập
              </Typography>
            </Box>
          </Box>}

          {isMobile && <Box sx={{ flex: 1 }} />}

          {!isMobile && (
            <Autocomplete
              size="small"
              options={searchOptions}
              value={searchValue}
              onChange={(_, option) => {
                if (option) navigate(option.path);
                setSearchValue(null);
              }}
              getOptionLabel={(option) => option.label}
              sx={{
                width: 'min(44vw, 460px)', mr: 'auto',
                '& .MuiOutlinedInput-root': { borderRadius: 99, backgroundColor: t.subtle },
              }}
              renderInput={(params) => (
                <TextField {...params} placeholder="Tìm kiếm..." InputProps={{
                  ...params.InputProps,
                  startAdornment: <><SearchRounded sx={{ color: t.faint, mr: 1, fontSize: 20 }} />{params.InputProps.startAdornment}</>,
                }} />
              )}
            />
          )}

          <NotificationBell color={t.muted} />

          <Tooltip title={t.isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
            <IconButton onClick={toggleTheme} size="small" sx={iconBtnSx}>
              {t.isDark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
            </IconButton>
          </Tooltip>

          {!isMobile && <Divider orientation="vertical" flexItem sx={{ my: 1.5, mx: 0.5 }} />}

          <Box onClick={goProfile} sx={{
            display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer',
            px: 1, py: 0.65, borderRadius: 99, transition: 'background-color .18s ease',
            '&:hover': { backgroundColor: t.subtle },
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
      </AppBar>

      {/* ═══ MOBILE DRAWER ═══ */}
      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{ '& .MuiDrawer-paper': { width: 292, background: 'linear-gradient(180deg, #1d3e72 0%, #172e55 52%, #142849 100%)', color: '#fff', borderLeft: '1px solid rgba(255,255,255,.16)' } }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography sx={{ fontWeight: 700, color: '#fff' }}>{displayName}</Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,.68)' }}>{roleLabel}</Typography>
          </Box>
          <IconButton onClick={() => setMobileOpen(false)} sx={{ color: 'rgba(255,255,255,.82)' }} aria-label="Đóng menu">
            <CloseRounded />
          </IconButton>
        </Box>
        <Divider sx={{ borderColor: 'rgba(255,255,255,.16)' }} />
        <List sx={{ py: 1, flex: 1, overflowY: 'auto' }}>
          {navItems.map((item) => {
            const hasChildren = !!item.children;
            const isActive = isGroupActive(item);
            const isExpanded = currentExpanded === undefined ? isActive : currentExpanded === item.label;
            const rowSx = (active) => ({
              py: 1, px: 2.5,
              borderLeft: `3px solid ${active ? '#8bb8ff' : 'transparent'}`,
              color: active ? '#fff' : 'rgba(255,255,255,.82)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,.1)' },
            });
            const textProps = (active, small) => ({
              fontSize: small ? '0.85rem' : '0.9rem',
              fontWeight: active ? 700 : 500,
              color: active ? '#fff' : 'rgba(255,255,255,.82)',
            });

            if (hasChildren) {
              return (
                <Box key={item.label}>
                  <ListItem disablePadding>
                    <ListItemButton onClick={() => toggleNavGroup(item.label, isExpanded)} sx={rowSx(isActive)}>
                      <ListItemText
                        primary={item.path === '/notifications' && unreadNotifications > 0 ? (
                          <Box component="span" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                            <Box component="span">{item.label}</Box>
                            <Box component="span" sx={{
                              minWidth: 18, height: 18, px: 0.5, borderRadius: 9,
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              color: '#fff', backgroundColor: '#d32f2f', fontSize: '0.68rem', fontWeight: 700,
                            }}>{Math.min(unreadNotifications, 99)}</Box>
                          </Box>
                        ) : item.label}
                        primaryTypographyProps={textProps(isActive)}
                      />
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
        <Divider sx={{ borderColor: 'rgba(255,255,255,.16)' }} />
        <ListItemButton onClick={handleLogout} sx={{ py: 1.25, px: 2.5, gap: 1.5, color: t.error }}>
          <LogoutOutlined fontSize="small" />
          <ListItemText primary="Đăng xuất" primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }} />
        </ListItemButton>
      </Drawer>

      {/* ═══ MAIN CONTENT ═══ */}
      <Box ref={scrollRef} id="main-scroll-container" sx={{
        pt: `${headerHeight}px`, minHeight: '100vh', ml: { md: `${sidebarWidth}px` },
      }}>
        <Box id="main-content" component="main" key={location.pathname} className="page-enter"
          sx={{ px: { xs: 2, md: 3 }, py: { xs: 2.5, md: 3 }, width: '100%', maxWidth: 1680, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
