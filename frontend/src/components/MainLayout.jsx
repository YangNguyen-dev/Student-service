import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/useAuth';
import { useThemeMode } from '../context/useThemeMode';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
<<<<<<< HEAD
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
=======
  Box, AppBar, Toolbar, Typography, IconButton, Avatar, Tooltip, Autocomplete, TextField,
  useMediaQuery, useTheme, Drawer, List, ListItem, ListItemButton, ListItemText, Collapse,
  Menu, MenuItem, ListItemIcon, Divider,
} from '@mui/material';
import {
  MenuRounded, LogoutOutlined, LightModeOutlined, DarkModeOutlined,
  ExpandLessRounded, ExpandMoreRounded, KeyboardArrowDownRounded,
  SearchRounded, HomeRounded, AutoStoriesOutlined, WorkspacePremiumOutlined, CalendarMonthOutlined,
  CampaignOutlined, AccountCircleOutlined, GroupsOutlined, InsightsOutlined, InboxOutlined,
  MenuBookOutlined, MeetingRoomOutlined, EventNoteOutlined, BadgeOutlined, PersonOutlineRounded,
  ChevronLeftRounded, ChevronRightRounded,
>>>>>>> code/unittest
} from '@mui/icons-material';
import { ROLES, ROLE_LABELS, SCHOOL_INFO } from '../constants';
import NotificationBell from './NotificationBell';
import { notificationService, NOTIFICATIONS_CHANGED_EVENT } from '../services/notificationService';
import { studentService } from '../services/studentService';
import { useTokens, FONT_SCRIPT } from '../theme/tokens';
import { SchoolCrest, SchoolSketch } from './SchoolArt';

const HEADER_HEIGHT = 76;
const SIDEBAR_WIDTH = 236;
const SIDEBAR_COLLAPSED_WIDTH = 76;
const SIDEBAR_BG = 'linear-gradient(180deg, #1E3A6E 0%, #19315E 55%, #152A52 100%)';
const ACTIVE_BG = 'linear-gradient(100deg, #3567C4 0%, #2C59AE 100%)';

/** Mục hồ sơ HS dùng chung đường dẫn /student/profile, phân biệt bằng ?tab=. */
const profileTab = (loc) => new URLSearchParams(loc.search).get('tab');

/**
 * Menu theo vai trò. badge: 'notifications' → hiện số thông báo chưa đọc.
 * match(location): tùy chọn, khi mục dùng chung đường dẫn với mục khác.
 */
const NAV_ITEMS = {
  [ROLES.ADMIN]: [
<<<<<<< HEAD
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
=======
    { label: 'Tổng quan', path: '/dashboard', icon: <HomeRounded /> },
    { label: 'Hộp thư', path: '/notifications', icon: <InboxOutlined />, badge: 'notifications' },
    {
      label: 'Nhân sự', icon: <GroupsOutlined />,
      children: [
        { label: 'Người dùng', path: '/admin/users' },
        { label: 'Duyệt đăng ký', path: '/admin/registrations' },
        { label: 'Học sinh', path: '/admin/students' },
        { label: 'Giáo viên', path: '/admin/teachers' },
      ],
    },
    {
      label: 'Đào tạo', icon: <MenuBookOutlined />,
      children: [
        { label: 'Lớp học', path: '/admin/classrooms' },
        { label: 'Môn học', path: '/admin/subjects' },
      ],
    },
    {
      label: 'Thời khóa biểu', icon: <CalendarMonthOutlined />,
      children: [
        { label: 'Năm học & Học kỳ', path: '/admin/semesters' },
        { label: 'Thời khóa biểu', path: '/admin/schedules' },
      ],
    },
    {
      label: 'Phòng học', icon: <MeetingRoomOutlined />,
      children: [
        { label: 'Danh mục phòng', path: '/admin/rooms' },
        { label: 'Duyệt yêu cầu phòng', path: '/admin/room-requests' },
      ],
    },
    { label: 'Đơn nghỉ', path: '/admin/leave-requests', icon: <EventNoteOutlined /> },
    {
      label: 'Thông báo', icon: <CampaignOutlined />,
      children: [
        { label: 'Soạn thông báo', path: '/admin/announcements' },
        { label: 'Nhắc việc', path: '/admin/reminders' },
        { label: 'Nhật ký thao tác', path: '/admin/audit-logs' },
      ],
    },
    { label: 'Thống kê', path: '/admin/statistics', icon: <InsightsOutlined /> },
>>>>>>> code/unittest
  ],
  [ROLES.TEACHER]: [
    { label: 'Trang chủ', path: '/dashboard', icon: <HomeRounded /> },
    { label: 'Hộp thư', path: '/notifications', icon: <InboxOutlined />, badge: 'notifications' },
    {
      label: 'Lớp học', icon: <GroupsOutlined />,
      children: [
        { label: 'Lớp chủ nhiệm', path: '/teacher/homeroom' },
        { label: 'Lớp giảng dạy', path: '/teacher/teaching' },
        { label: 'Hạnh kiểm', path: '/teacher/conduct' },
      ],
    },
    {
      label: 'Lịch & phòng', icon: <CalendarMonthOutlined />,
      children: [
        { label: 'Lịch dạy', path: '/teacher/schedule' },
        { label: 'Phòng học', path: '/teacher/rooms' },
      ],
    },
    { label: 'Đơn nghỉ', path: '/teacher/leave', icon: <EventNoteOutlined /> },
    {
      label: 'Thông báo', icon: <CampaignOutlined />,
      children: [
        { label: 'Soạn thông báo', path: '/teacher/announcements' },
        { label: 'Nhắc việc', path: '/teacher/reminders' },
      ],
    },
    { label: 'Thống kê', path: '/teacher/statistics', icon: <InsightsOutlined /> },
    { label: 'Cá nhân', path: '/teacher/profile', icon: <AccountCircleOutlined /> },
  ],
  [ROLES.STUDENT]: [
    { label: 'Trang chủ', path: '/dashboard', icon: <HomeRounded /> },
    {
      label: 'Học tập', icon: <AutoStoriesOutlined />,
      children: [
        { label: 'Hạnh kiểm', path: '/student/conduct' },
        { label: 'Đơn nghỉ phép', path: '/student/leave' },
      ],
    },
    { label: 'Điểm số', path: '/student/grades', icon: <WorkspacePremiumOutlined /> },
    { label: 'Thời khóa biểu', path: '/student/schedule', icon: <CalendarMonthOutlined /> },
    { label: 'Thông báo', path: '/notifications', icon: <CampaignOutlined />, badge: 'notifications' },
    {
      label: 'Cá nhân', icon: <AccountCircleOutlined />,
      children: [
        {
          label: 'Tài khoản', path: '/student/profile',
          match: (loc) => loc.pathname === '/student/profile' && (!profileTab(loc) || profileTab(loc) === 'account'),
        },
        {
          label: 'Hồ sơ học sinh', path: '/student/profile?tab=record',
          match: (loc) => loc.pathname === '/student/profile' && !!profileTab(loc) && profileTab(loc) !== 'account',
        },
      ],
    },
  ],
};

/** Mục đang mở: đúng đường dẫn hoặc trang con của nó (VD /notifications/12). */
function isItemActive(item, loc) {
  if (item.match) return item.match(loc);
  const path = item.path.split('?')[0];
  if (loc.pathname === path) return true;
  return path !== '/dashboard' && loc.pathname.startsWith(`${path}/`);
}

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <Box component="span" sx={{
      minWidth: 20, height: 20, px: 0.6, borderRadius: 10, flexShrink: 0,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', backgroundColor: '#E5484D', fontSize: '0.7rem', fontWeight: 700,
    }}>{count > 99 ? '99+' : count}</Box>
  );
}

/** Nội dung thanh bên (dùng cho cả thanh cố định trên desktop và drawer trên mobile). */
function SidebarContent({ items, collapsed, unread, onNavigate, onToggleCollapse }) {
  const location = useLocation();
  const [expansion, setExpansion] = useState({ path: location.pathname, label: undefined });
  const current = expansion.path === location.pathname ? expansion.label : undefined;
  const groupActive = (item) => (item.children ? item.children.some((c) => isItemActive(c, location)) : isItemActive(item, location));

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', color: '#fff', px: collapsed ? 1.25 : 1.75, pt: 2.5, pb: 1.5 }}>
      {/* Huy hiệu + tên trường */}
      <Box role="button" tabIndex={0} onClick={() => onNavigate('/dashboard')}
        onKeyDown={(e) => { if (e.key === 'Enter') onNavigate('/dashboard'); }}
        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', cursor: 'pointer', mb: collapsed ? 2 : 3 }}>
        <SchoolCrest size={collapsed ? 48 : 92} />
        {!collapsed && (
          <>
            <Typography sx={{ mt: 1, fontWeight: 700, fontSize: '1rem', lineHeight: 1.3, color: '#fff' }}>
              {SCHOOL_INFO.name}
            </Typography>
            <Typography sx={{ mt: 0.25, fontSize: '0.72rem', color: 'rgba(255,255,255,.72)' }}>
              {SCHOOL_INFO.motto}
            </Typography>
          </>
        )}
      </Box>

      <List component="nav" aria-label="Điều hướng chính" sx={{
        p: 0, display: 'grid', alignContent: 'start', gap: 0.75, flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden',
        '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,.2)', borderRadius: 2 },
      }}>
        {items.map((item) => {
          const active = groupActive(item);
          const expanded = current === undefined ? active : current === item.label;
          const count = item.badge === 'notifications' ? unread : 0;
          const handleClick = () => {
            if (!item.children) { onNavigate(item.path); return; }
            if (collapsed) { onToggleCollapse?.(); setExpansion({ path: location.pathname, label: item.label }); return; }
            setExpansion({ path: location.pathname, label: expanded ? '' : item.label });
          };
          return (
            <Box key={item.label}>
              <ListItem disablePadding>
                <Tooltip title={collapsed ? item.label : ''} placement="right">
                  <ListItemButton onClick={handleClick} aria-label={collapsed ? item.label : undefined} sx={{
                    minHeight: 46, borderRadius: 2, px: collapsed ? 0 : 1.5, gap: 1.5,
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    color: active ? '#fff' : 'rgba(255,255,255,.84)',
                    transition: 'background .18s ease, color .18s ease',
                    '&:hover': { backgroundColor: 'rgba(255,255,255,.09)', color: '#fff' },
                    ...(active && (!item.children || !expanded || collapsed) ? {
                      background: ACTIVE_BG, boxShadow: '0 6px 16px rgba(6,20,48,.28)',
                      '&:hover': { background: ACTIVE_BG },
                    } : {}),
                  }}>
                    <Box sx={{ position: 'relative', display: 'flex', '& .MuiSvgIcon-root': { fontSize: 23 } }}>
                      {item.icon}
                      {collapsed && count > 0 && (
                        <Box sx={{ position: 'absolute', top: -6, right: -10 }}><CountBadge count={count} /></Box>
                      )}
                    </Box>
                    {!collapsed && (
                      <>
                        <ListItemText primary={item.label}
                          primaryTypographyProps={{ fontSize: '0.92rem', fontWeight: active ? 600 : 500, noWrap: true }} />
                        <CountBadge count={count} />
                        {item.children && (expanded
                          ? <ExpandLessRounded sx={{ fontSize: 20, opacity: 0.85 }} />
                          : <ExpandMoreRounded sx={{ fontSize: 20, opacity: 0.85 }} />)}
                      </>
                    )}
                  </ListItemButton>
                </Tooltip>
              </ListItem>
              {item.children && !collapsed && (
                <Collapse in={expanded} timeout="auto" unmountOnExit>
                  <List disablePadding sx={{ mt: 0.5, ml: 2.25, pl: 1.25, borderLeft: '1px solid rgba(255,255,255,.16)' }}>
                    {item.children.map((child) => {
                      const childActive = isItemActive(child, location);
                      return (
                        <ListItem key={child.path} disablePadding>
                          <ListItemButton onClick={() => onNavigate(child.path)} sx={{
                            minHeight: 38, px: 1.5, borderRadius: 1.5,
                            color: childActive ? '#fff' : 'rgba(255,255,255,.7)',
                            background: childActive ? ACTIVE_BG : 'transparent',
                            '&:hover': { backgroundColor: 'rgba(255,255,255,.09)', color: '#fff', ...(childActive ? { background: ACTIVE_BG } : {}) },
                          }}>
                            <ListItemText primary={child.label}
                              primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: childActive ? 600 : 400, noWrap: true }} />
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

      {/* Chân thanh bên: phác họa trường + khẩu hiệu */}
      {!collapsed && (
        <Box sx={{
          position: 'relative', mt: 2, mx: -1.75, textAlign: 'center', pointerEvents: 'none',
          // màn hình thấp: nhường chỗ cho menu
          '@media (max-height: 940px)': { display: 'none' },
        }}>
          <SchoolSketch />
          <Typography sx={{
            fontFamily: FONT_SCRIPT, fontSize: '1.22rem', lineHeight: 1.25, color: 'rgba(255,255,255,.9)',
            transform: 'rotate(-5deg)', mt: 0.75,
          }}>
            {SCHOOL_INFO.slogan[0]}<br />{SCHOOL_INFO.slogan[1]}
          </Typography>
        </Box>
      )}
      {onToggleCollapse && (
        <Box sx={{ display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end', mt: 1 }}>
          <Tooltip title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'} placement="right">
            <IconButton size="small" onClick={onToggleCollapse}
              aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
              sx={{ color: 'rgba(255,255,255,.7)', '&:hover': { color: '#fff', backgroundColor: 'rgba(255,255,255,.12)' } }}>
              {collapsed ? <ChevronRightRounded fontSize="small" /> : <ChevronLeftRounded fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Box>
  );
}

export default function MainLayout() {
  const { user, logout } = useAuth();
  const { toggleTheme } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const t = useTokens();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');
  const [unread, setUnread] = useState(0);
  const [className, setClassName] = useState('');
  const [searchValue, setSearchValue] = useState(null);
  const [accountAnchor, setAccountAnchor] = useState(null);
  const scrollRef = useRef(null);

<<<<<<< HEAD
  // Dropdown menu state (desktop)
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [menuLabel, setMenuLabel] = useState('');

  // Mobile collapse state
  const [mobileExpanded, setMobileExpanded] = useState('');

  useEffect(() => { scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); }, [location.pathname]);
=======
  useEffect(() => { window.scrollTo({ top: 0 }); }, [location.pathname]);
  useEffect(() => { localStorage.setItem('sidebar-collapsed', String(collapsed)); }, [collapsed]);
  useEffect(() => {
    const refreshUnread = async () => {
      try { setUnread(await notificationService.unreadCount()); } catch { /* chuông tự thử lại */ }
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
  // Học sinh: hiện lớp cạnh vai trò ("Học sinh · 10A1")
  useEffect(() => {
    if (user?.role !== ROLES.STUDENT) return undefined;
    let alive = true;
    studentService.getProfile()
      .then((p) => { if (alive) setClassName(p?.classroomName || ''); })
      .catch(() => {});
    return () => { alive = false; };
  }, [user?.role]);
>>>>>>> code/unittest

  const navItems = NAV_ITEMS[user?.role] || NAV_ITEMS[ROLES.STUDENT];
  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;
  const roleLabel = [ROLE_LABELS[user?.role], user?.role === ROLES.STUDENT ? className : null].filter(Boolean).join(' · ');
  const avatarSrc = user?.avatarUrl ? `/api${user.avatarUrl}` : undefined;
  const displayName = user?.fullName || user?.username;
  const searchOptions = navItems.flatMap((item) => item.children || [item])
    .filter((item) => item.path)
    .map((item) => ({ label: item.label, path: item.path }));
  const profilePath = user?.role === ROLES.TEACHER ? '/teacher/profile'
    : user?.role === ROLES.STUDENT ? '/student/profile' : null;

<<<<<<< HEAD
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
=======
  const go = (path) => { navigate(path); setMobileOpen(false); };
  const handleLogout = () => { setAccountAnchor(null); logout(); navigate('/login', { replace: true }); };
  const roundBtnSx = {
    width: 44, height: 44, borderRadius: '50%', color: t.muted,
    backgroundColor: t.paper, border: `1px solid ${t.border}`,
    boxShadow: t.isDark ? 'none' : '0 4px 12px rgba(30,58,98,.06)',
    '&:hover': { color: t.primary, backgroundColor: t.paper, borderColor: t.primary },
  };
>>>>>>> code/unittest

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: t.bg }}>
      {/* ═══ THANH BÊN (desktop) ═══ */}
      {!isMobile && (
        <Box component="aside" sx={{
          position: 'fixed', inset: '0 auto 0 0', width: sidebarWidth, zIndex: 1201,
          background: SIDEBAR_BG, boxShadow: '6px 0 24px rgba(20,40,73,.12)',
          overflow: 'hidden', transition: 'width .22s ease',
        }}>
          <SidebarContent items={navItems} collapsed={collapsed} unread={unread}
            onNavigate={go} onToggleCollapse={() => setCollapsed((c) => !c)} />
        </Box>
      )}

<<<<<<< HEAD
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
=======
      {/* ═══ THANH TRÊN ═══ */}
      <AppBar position="fixed" elevation={0} sx={{
        backgroundColor: t.isDark ? 'rgba(17,26,43,.86)' : 'rgba(243,246,252,.86)',
        backdropFilter: 'blur(12px)', color: t.ink, zIndex: 1200,
        ml: { md: `${sidebarWidth}px` }, width: { md: `calc(100% - ${sidebarWidth}px)` },
        transition: 'margin .22s ease, width .22s ease',
      }}>
        <Toolbar disableGutters sx={{
          minHeight: `${HEADER_HEIGHT}px !important`, height: HEADER_HEIGHT, px: { xs: 2, md: 3 }, gap: { xs: 1, md: 1.75 },
        }}>
          {isMobile && (
            <IconButton onClick={() => setMobileOpen(true)} sx={{ color: t.ink }} aria-label="Mở menu">
              <MenuRounded />
            </IconButton>
>>>>>>> code/unittest
          )}

          <Autocomplete
            size="small"
            options={searchOptions}
            value={searchValue}
            onChange={(_, option) => { if (option) navigate(option.path); setSearchValue(null); }}
            getOptionLabel={(option) => option.label}
            noOptionsText="Không tìm thấy chức năng"
            forcePopupIcon={false}
            sx={{
              flex: { xs: 1, md: '0 1 600px' }, mr: 'auto',
              '& .MuiOutlinedInput-root': {
                height: 48, borderRadius: 99, backgroundColor: t.paper, pl: '14px !important',
                boxShadow: t.isDark ? 'none' : '0 4px 14px rgba(30,58,98,.05)',
              },
            }}
            renderInput={(params) => (
              <TextField {...params} placeholder="Tìm kiếm..." InputProps={{
                ...params.InputProps,
                startAdornment: <><SearchRounded sx={{ color: t.faint, mr: 1, fontSize: 24 }} />{params.InputProps.startAdornment}</>,
              }} />
            )}
          />

          <NotificationBell color={t.ink} />

          <Tooltip title={t.isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
            <IconButton onClick={toggleTheme} sx={roundBtnSx} aria-label="Đổi giao diện sáng/tối">
              {t.isDark ? <DarkModeOutlined fontSize="small" /> : <LightModeOutlined fontSize="small" />}
            </IconButton>
          </Tooltip>

          <Box role="button" tabIndex={0} aria-haspopup="menu"
            onClick={(e) => setAccountAnchor(e.currentTarget)}
            onKeyDown={(e) => { if (e.key === 'Enter') setAccountAnchor(e.currentTarget); }}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer', pl: 0.5, pr: 1, py: 0.5,
              borderRadius: 99, '&:hover': { backgroundColor: t.isDark ? t.subtle : 'rgba(40,93,168,.06)' },
            }}>
            <Avatar src={avatarSrc} sx={{
              width: 48, height: 48, fontSize: 18, border: `2px solid ${t.paper}`,
              boxShadow: '0 3px 10px rgba(30,58,98,.15)',
              backgroundColor: avatarSrc ? 'transparent' : t.primarySoft, color: t.primary,
            }}>
              {!avatarSrc && ((displayName || 'U').trim().split(/\s+/).pop()?.charAt(0)?.toUpperCase() || 'U')}
            </Avatar>
            {!isMobile && (
              <Box sx={{ minWidth: 0, maxWidth: 200 }}>
                <Typography noWrap sx={{ color: t.ink, fontWeight: 600, fontSize: '0.92rem', lineHeight: 1.3 }}>{displayName}</Typography>
                <Typography noWrap sx={{ color: t.muted, fontSize: '0.78rem', lineHeight: 1.3 }}>{roleLabel}</Typography>
              </Box>
            )}
            {!isMobile && <KeyboardArrowDownRounded sx={{ color: t.muted, fontSize: 20 }} />}
          </Box>
          <Menu anchorEl={accountAnchor} open={!!accountAnchor} onClose={() => setAccountAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{ paper: { sx: { mt: 1, minWidth: 220 } } }}>
            <Box sx={{ px: 2, py: 1.25 }}>
              <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>{displayName}</Typography>
              <Typography variant="caption" sx={{ color: t.muted }}>{roleLabel}</Typography>
            </Box>
            <Divider />
            {profilePath && (
              <MenuItem onClick={() => { setAccountAnchor(null); navigate(profilePath); }}>
                <ListItemIcon><PersonOutlineRounded fontSize="small" /></ListItemIcon>Thông tin tài khoản
              </MenuItem>
            )}
            {user?.role === ROLES.STUDENT && (
              <MenuItem onClick={() => { setAccountAnchor(null); navigate('/student/profile?tab=record'); }}>
                <ListItemIcon><BadgeOutlined fontSize="small" /></ListItemIcon>Hồ sơ học sinh
              </MenuItem>
            )}
            <MenuItem onClick={() => { setAccountAnchor(null); navigate('/notifications'); }}>
              <ListItemIcon><InboxOutlined fontSize="small" /></ListItemIcon>Hộp thư thông báo
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout} sx={{ color: t.error }}>
              <ListItemIcon sx={{ color: 'inherit' }}><LogoutOutlined fontSize="small" /></ListItemIcon>Đăng xuất
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

<<<<<<< HEAD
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
=======
      {/* ═══ MENU MOBILE ═══ */}
      <Drawer anchor="left" open={mobileOpen} onClose={() => setMobileOpen(false)}
        sx={{ '& .MuiDrawer-paper': { width: 280, background: SIDEBAR_BG, border: 0 } }}>
        <SidebarContent items={navItems} collapsed={false} unread={unread} onNavigate={go} />
>>>>>>> code/unittest
      </Drawer>

      {/* ═══ NỘI DUNG ═══ */}
      <Box ref={scrollRef} id="main-scroll-container" sx={{
        pt: `${HEADER_HEIGHT}px`, minHeight: '100vh', ml: { md: `${sidebarWidth}px` }, transition: 'margin .22s ease',
      }}>
        <Box id="main-content" component="main" key={location.pathname} className="page-enter"
          sx={{ px: { xs: 2, md: 3 }, pt: { xs: 1, md: 1 }, pb: { xs: 3, md: 4 }, width: '100%', maxWidth: 1680, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

