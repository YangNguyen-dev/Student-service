import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Avatar, Skeleton, Button, Card, CircularProgress,
  Table, TableHead, TableBody, TableRow, TableCell,
} from '@mui/material';
import {
  PeopleRounded, SchoolRounded, PersonRounded, ClassRounded, BookRounded,
  GradeRounded, ScheduleRounded, HomeRounded, ChevronRightRounded,
  TrendingUpRounded, CampaignRounded, ArrowForwardRounded, MenuBookRounded,
  StarRounded, EmojiEventsRounded,
} from '@mui/icons-material';
import { studentService } from '../services/studentService';
import { teacherService } from '../services/teacherService';
import { adminService } from '../services/adminService';
import { notificationService } from '../services/notificationService';
import { useTokens } from '../theme/tokens';
import { PageHeader, Section, Stat, EmptyState, Tag } from '../components/ui';

/* ───── helpers ───── */
const getGradeLabel = (s) => {
  if (s >= 8) return 'Giỏi';
  if (s >= 6.5) return 'Khá';
  if (s >= 5) return 'Trung bình';
  return 'Yếu';
};
const DAYS_MAP = {
  1: 'MONDAY', 2: 'TUESDAY', 3: 'WEDNESDAY', 4: 'THURSDAY', 5: 'FRIDAY', 6: 'SATURDAY',
};
const PERIOD_TIMES = {
  1: '7:00 – 7:45', 2: '7:55 – 8:40', 3: '9:00 – 9:45',
  4: '9:55 – 10:40', 5: '10:50 – 11:35',
};
const getCurrentDay = () => DAYS_MAP[new Date().getDay()] || null;

const WEEKDAY_NAMES = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
/** "Thứ Ba, 8/12/2026" */
const formatToday = () => {
  const d = new Date();
  return `${WEEKDAY_NAMES[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};
const formatRelativeTime = (value) => {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 60) return minutes < 1 ? 'Vừa xong' : `${minutes} phút trước`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
  return `${Math.floor(minutes / 1440)} ngày trước`;
};

/* ───── Khối trình bày dùng chung trong trang ───── */

/** Danh sách thông tin dạng "nhãn — giá trị", kẻ dòng mảnh. */
function InfoList({ rows }) {
  const t = useTokens();
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {rows.map((row, i) => (
        <Box key={i} sx={{
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, py: 1,
          borderBottom: i < rows.length - 1 ? `1px solid ${t.border}` : 'none',
        }}>
          <Typography component="dt" variant="body2" sx={{ color: t.muted, flexShrink: 0 }}>
            {row.label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{
            m: 0, color: t.ink, fontWeight: 500, textAlign: 'right', minWidth: 0,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {row.value || '—'}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Khối hồ sơ: avatar chữ cái + tên + danh sách thông tin. */
function ProfileSection({ title, avatarUrl, name, caption, rows }) {
  const t = useTokens();
  return (
    <Section title={title} sx={{ height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <Avatar src={avatarUrl} sx={{
          width: 52, height: 52, bgcolor: t.primarySoft, color: t.primary,
          fontWeight: 600, fontSize: '1.25rem',
        }}>
          {(name || '?')[0]}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ color: t.ink, fontSize: '1.05rem', lineHeight: 1.3 }}>
            {name}
          </Typography>
          {caption && <Typography variant="caption" sx={{ color: t.muted }}>{caption}</Typography>}
        </Box>
      </Box>
      <InfoList rows={rows} />
    </Section>
  );
}

/** Lịch hôm nay: mỗi tiết một dòng — "Tiết n" | nội dung | giờ. */
function TodaySchedule({ title, today, items, sundayText, emptyText, showClass = false }) {
  const t = useTokens();
  return (
    <Section title={title} noPadding sx={{ mb: 2.5 }}>
      {today === null ? (
        <EmptyState title="Hôm nay là Chủ nhật" hint={sundayText} sx={{ py: 4 }} />
      ) : items.length === 0 ? (
        <EmptyState title={emptyText} sx={{ py: 4 }} />
      ) : (
        items.map((s, i) => {
          const isCeremony = s.scheduleType === 'CEREMONY';
          const isHomeroom = s.scheduleType === 'HOMEROOM';
          const isSpecial = isCeremony || isHomeroom;
          const subjectLabel = isCeremony ? 'Chào cờ' : isHomeroom ? 'Sinh hoạt lớp' : s.subject;
          return (
            <Box key={i} sx={{
              display: 'flex', alignItems: 'baseline', gap: 1.5, px: 2.5, py: 1.25,
              borderBottom: i < items.length - 1 ? `1px solid ${t.border}` : 'none',
            }}>
              <Typography className="tabular" variant="caption" sx={{
                color: t.muted, fontWeight: 600, minWidth: 44, textTransform: 'uppercase', letterSpacing: '0.04em',
              }}>
                Tiết {s.period}
              </Typography>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{
                  fontWeight: 500, color: isSpecial ? t.muted : t.ink,
                  fontStyle: isSpecial ? 'italic' : 'normal',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {subjectLabel}
                </Typography>
                <Typography className="tabular" variant="caption" sx={{ color: t.faint }}>
                  {showClass ? `${s.classroomName} · ${PERIOD_TIMES[s.period] || ''}` : PERIOD_TIMES[s.period]}
                </Typography>
              </Box>
            </Box>
          );
        })
      )}
    </Section>
  );
}

/** Danh sách liên kết nhanh — dòng kẻ, hover đổi nền nhẹ. */
function QuickLinks({ items, navigate }) {
  const t = useTokens();
  return (
    <Section title="Truy cập nhanh" noPadding>
      {items.map((item, i) => (
        <Box key={i} role="button" tabIndex={0}
          onClick={() => navigate(item.path)}
          onKeyDown={(e) => { if (e.key === 'Enter') navigate(item.path); }}
          sx={{
            display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.25, cursor: 'pointer',
            borderBottom: i < items.length - 1 ? `1px solid ${t.border}` : 'none',
            '&:hover': { bgcolor: t.subtle },
            '& .MuiSvgIcon-root': { fontSize: 18 },
          }}>
          <Box sx={{ color: t.muted, display: 'flex' }}>{item.icon}</Box>
          <Typography variant="body2" sx={{ color: t.ink, fontWeight: 500, flex: 1 }}>
            {item.label}
          </Typography>
          <ChevronRightRounded sx={{ color: t.faint }} />
        </Box>
      ))}
    </Section>
  );
}

/* ═══════════════════════════════════════════════════════
   STUDENT DASHBOARD
   ═══════════════════════════════════════════════════════ */
function StudentDashboard({ user, navigate }) {
  const t = useTokens();
  const [profile, setProfile] = useState(null);
  const [grades, setGrades] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notificationsError, setNotificationsError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, g, s] = await Promise.all([
          studentService.getProfile(),
          studentService.getGrades(),
          studentService.getSchedule(),
        ]);
        setProfile(p); setGrades(g); setSchedule(s);
      } catch { /* silent */ }
      finally { setLoading(false); }
    })();
    notificationService.list({})
      .then((items) => setNotifications(Array.isArray(items) ? items.slice(0, 3) : []))
      .catch(() => setNotificationsError(true));
  }, []);

  const totalAvg = grades.length > 0
    ? grades.reduce((s, g) => s + (g.averageScore || 0), 0) / grades.length : 0;
  const excellentCount = grades.filter(g => g.averageScore >= 8).length;

  const avatarUrl = profile?.avatarUrl
    ? `/api${profile.avatarUrl}`
    : user?.avatarUrl ? `/api${user.avatarUrl}` : null;

  if (loading) return <DashboardSkeleton />;

  const name = profile?.fullName || user?.fullName;
  const weekdays = [
    { key: 'MONDAY', label: 'Thứ 2' },
    { key: 'TUESDAY', label: 'Thứ 3' },
    { key: 'WEDNESDAY', label: 'Thứ 4' },
    { key: 'THURSDAY', label: 'Thứ 5' },
    { key: 'FRIDAY', label: 'Thứ 6' },
  ];
  const average = grades.length ? totalAvg : 0;
  const actionCards = [
    { label: 'Thời khóa biểu', detail: 'Xem lịch học tuần', path: '/student/schedule', icon: <ScheduleRounded />, color: '#3478e5', tint: '#eaf1ff' },
    { label: 'Điểm số', detail: 'Theo dõi kết quả', path: '/student/grades', icon: <GradeRounded />, color: '#8b55d9', tint: '#f2ebff' },
    { label: 'Hạnh kiểm', detail: 'Theo dõi rèn luyện', path: '/student/conduct', icon: <SchoolRounded />, color: '#21a579', tint: '#e7f6f0' },
    { label: 'Thông báo', detail: 'Tin mới từ nhà trường', path: '/notifications', icon: <CampaignRounded />, color: '#e78b32', tint: '#fff2e5' },
  ];

  return (
    <Box sx={{ display: 'grid', gap: 2.25 }}>
      <Box sx={{
        minHeight: { xs: 168, md: 174 }, borderRadius: 2.5, overflow: 'hidden', position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        px: { xs: 2.5, md: 4 }, py: 3,
        color: '#fff', background: 'linear-gradient(105deg, #1d4e8d 0%, #397fbe 48%, #15345e 100%)',
        '&::before': {
          content: '""', position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 78% 15%, rgba(196,226,255,.32), transparent 30%), radial-gradient(ellipse at 92% 105%, rgba(8,31,66,.62), transparent 42%), linear-gradient(90deg, rgba(13,43,83,.12), transparent 60%)',
        },
      }}>
        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 700 }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: '1.55rem', md: '2rem' }, lineHeight: 1.2, mb: 0.75 }}>
            Chào mừng bạn trở lại!
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,.88)', fontSize: { xs: '0.95rem', md: '1.1rem' } }}>
            Học tập chăm chỉ – Vững bước tương lai
          </Typography>
          <Box sx={{ mt: 1.5, width: 70, height: 3, borderRadius: 9, backgroundColor: 'rgba(255,255,255,.76)' }} />
        </Box>
        <Box sx={{
          position: 'relative', zIndex: 1, display: { xs: 'none', md: 'block' },
          mr: { md: 1.5 }, maxWidth: 245, textAlign: 'right',
        }}>
          <Typography sx={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: '1.1rem', lineHeight: 1.55, color: 'rgba(255,255,255,.92)' }}>
            “Tri thức hôm nay,<br />thành công ngày mai”
          </Typography>
          <Box sx={{ mt: 1, ml: 'auto', width: 82, height: 2, borderRadius: 9, backgroundColor: 'rgba(255,255,255,.78)', transform: 'rotate(-8deg)' }} />
        </Box>
      </Box>

      <Grid container spacing={1.5}>
        {actionCards.map((card) => (
          <Grid size={{ xs: 6, md: 3 }} key={card.label}>
            <Card onClick={() => navigate(card.path)} sx={{
              p: { xs: 1.5, md: 2 }, height: '100%', display: 'flex', alignItems: 'center', gap: 1.5,
              cursor: 'pointer', borderRadius: 2,
              '&:hover': { borderColor: card.color, transform: 'translateY(-1px)' },
            }}>
              <Box sx={{
                width: { xs: 42, md: 54 }, height: { xs: 42, md: 54 }, flexShrink: 0,
                borderRadius: '50%', display: 'grid', placeItems: 'center', color: card.color, backgroundColor: card.tint,
                '& .MuiSvgIcon-root': { fontSize: { xs: 22, md: 27 } },
              }}>{card.icon}</Box>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontWeight: 700, color: t.ink, fontSize: { xs: '0.82rem', md: '0.92rem' }, lineHeight: 1.35 }}>
                  {card.label}
                </Typography>
                <Typography sx={{ color: t.muted, fontSize: '0.72rem', display: { xs: 'none', sm: 'block' } }}>
                  {card.detail}
                </Typography>
              </Box>
              <ChevronRightRounded sx={{ color: t.faint, display: { xs: 'none', md: 'block' } }} />
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={1.75} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 5 }}>
          <Section title="Thời khóa biểu tuần" noPadding actions={
            <Button size="small" endIcon={<ArrowForwardRounded />} onClick={() => navigate('/student/schedule')}>Xem chi tiết</Button>
          }>
            <Table size="small" sx={{
              tableLayout: 'fixed',
              '& th, & td': { borderRight: `1px solid ${t.border}`, borderBottomColor: t.border },
              '& th:last-of-type, & td:last-of-type': { borderRight: 0 },
              '& th': { py: 1.4, color: t.muted, fontWeight: 700, backgroundColor: t.subtle },
              '& tbody tr:last-of-type td': { borderBottom: 0 },
            }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 98 }}>Thứ</TableCell>
                  <TableCell>Buổi sáng</TableCell>
                  <TableCell>Buổi chiều</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {weekdays.map((day) => {
                  const lessons = schedule.filter((lesson) => lesson.dayOfWeek === day.key)
                    .sort((a, b) => a.period - b.period);
                  return (
                    <TableRow key={day.key}>
                      <TableCell sx={{ color: t.primary, fontWeight: 700, whiteSpace: 'nowrap', py: 1.25 }}>{day.label}</TableCell>
                      {[lessons.filter((lesson) => lesson.period <= 5), lessons.filter((lesson) => lesson.period > 5)].map((session, sessionIndex) => (
                        <TableCell key={sessionIndex} sx={{ py: 1.25, px: 1.5, verticalAlign: 'top' }}>
                        {session.length ? session.map((lesson, index) => (
                          <Typography key={`${lesson.period}-${index}`} variant="body2" sx={{ lineHeight: 1.55 }}>
                            <Box component="span" sx={{ color: t.ink, fontWeight: 500 }}>
                              {lesson.scheduleType === 'CEREMONY' ? 'Chào cờ' : lesson.scheduleType === 'HOMEROOM' ? 'Sinh hoạt lớp' : lesson.subject}
                            </Box>
                            <Box component="span" sx={{ color: t.muted, display: 'block', fontSize: '0.72rem' }}>Tiết {lesson.period}</Box>
                          </Typography>
                        )) : <Typography variant="body2" sx={{ color: t.faint }}>—</Typography>}
                      </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Section>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Thông báo mới nhất" noPadding actions={
            <Button size="small" endIcon={<ArrowForwardRounded />} onClick={() => navigate('/notifications')}>Xem tất cả</Button>
          }>
            {notificationsError ? (
              <EmptyState title="Không tải được thông báo" hint="Vui lòng thử lại sau." sx={{ py: 3 }} />
            ) : notifications.length ? notifications.map((item, index) => (
              <Box key={item.notificationId} onClick={() => navigate(item.announcementId
                ? `/notifications/${item.notificationId}`
                : item.link || '/notifications')} sx={{
                display: 'flex', gap: 1.25, px: 2, py: 1.5, cursor: 'pointer',
                borderBottom: index < notifications.length - 1 ? `1px solid ${t.border}` : 'none',
                '&:hover': { backgroundColor: t.subtle },
              }}>
                <Box sx={{ width: 9, height: 9, mt: 0.7, borderRadius: '50%', flexShrink: 0, backgroundColor: index === 1 ? '#ef9d4b' : '#4385ed' }} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" sx={{ color: t.ink, fontWeight: item.isRead ? 500 : 700, lineHeight: 1.45 }}>
                    {item.title}
                  </Typography>
                  <Typography variant="caption" sx={{
                    color: t.muted, display: '-webkit-box', overflow: 'hidden',
                    WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', mt: 0.4,
                  }}>
                    {item.message || item.senderName || 'Thông báo từ nhà trường'}
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: t.faint, whiteSpace: 'nowrap' }}>
                  {formatRelativeTime(item.createdAt)}
                </Typography>
              </Box>
            )) : <EmptyState title="Chưa có thông báo mới" sx={{ py: 3 }} />}
          </Section>

          <Section title="Tổng quan học tập" sx={{ mt: 1.75 }} actions={
            <Button size="small" endIcon={<ArrowForwardRounded />} onClick={() => navigate('/student/grades')}>Chi tiết</Button>
          }>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                <CircularProgress variant="determinate" value={100} size={104} thickness={4} sx={{ color: t.subtle }} />
                <CircularProgress variant="determinate" value={average * 10} size={104} thickness={4} sx={{
                  color: average >= 8 ? '#29ae7a' : '#4385ed', position: 'absolute', left: 0,
                  [`& .MuiCircularProgress-circle`]: { strokeLinecap: 'round' },
                }} />
                <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>
                  <Typography sx={{ fontSize: '1.45rem', fontWeight: 700, color: t.ink, lineHeight: 1.1 }}>
                    {grades.length ? average.toFixed(1) : '—'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: t.muted }}>ĐTB</Typography>
                </Box>
              </Box>
              <Box>
                <Typography variant="body2" sx={{ color: t.ink, fontWeight: 600 }}>
                  {grades.length ? `Xếp loại ${getGradeLabel(average)}` : 'Chưa có kết quả'}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', color: t.muted, mt: 0.5 }}>{grades.length} môn học</Typography>
                <Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{excellentCount} môn đạt từ 8,0</Typography>
              </Box>
            </Box>
            {grades.length > 0 && (
              <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(grades.length, 5)}, minmax(0, 1fr))`, gap: 0.75, mt: 2, alignItems: 'end', height: 48 }}>
                {grades.slice(0, 5).map((grade, index) => (
                  <Box key={`${grade.subjectName}-${index}`} title={`${grade.subjectName}: ${grade.averageScore ?? '—'}`} sx={{
                    height: `${Math.max(14, (Number(grade.averageScore) || 0) * 4.5)}px`,
                    borderRadius: '4px 4px 0 0', backgroundColor: index % 2 ? '#7da8f4' : '#4e83df',
                  }} />
                ))}
              </Box>
            )}
          </Section>
        </Grid>

        <Grid size={{ xs: 12, lg: 3 }}>
          <Card sx={{ mb: 1.75, overflow: 'hidden', borderRadius: 2 }}>
            <Box sx={{
              height: 100, display: 'grid', placeItems: 'center',
              background: 'linear-gradient(135deg, #73a6e7 0%, #d7e8ff 55%, #8bb9ec 100%)',
            }}>
              <Avatar src={avatarUrl} sx={{
                width: 82, height: 82, border: '3px solid #fff', bgcolor: t.primarySoft, color: t.primary,
                fontSize: '1.8rem', transform: 'translateY(30px)',
              }}>{(name || '?')[0]}</Avatar>
            </Box>
            <Box sx={{ pt: 4.5, pb: 2, px: 2, textAlign: 'center' }}>
              <Typography sx={{ color: t.ink, fontWeight: 700, fontSize: '1.02rem' }}>{name}</Typography>
              <Typography variant="body2" sx={{ color: t.muted, mt: 0.25 }}>
                {profile?.classroomName ? `Lớp ${profile.classroomName}` : 'Học sinh'}
              </Typography>
              <Typography variant="body2" sx={{ color: t.primary, fontStyle: 'italic', mt: 1 }}>“Học tốt – Rèn luyện tốt”</Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-around', mt: 2, pt: 1.5, borderTop: `1px solid ${t.border}` }}>
                <Box sx={{ textAlign: 'center' }}>
                  <MenuBookRounded sx={{ color: t.primary, fontSize: 19 }} />
                  <Typography sx={{ color: t.primary, fontWeight: 700, fontSize: '1.15rem' }}>{grades.length}</Typography>
                  <Typography variant="caption" sx={{ color: t.muted }}>Môn học</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <StarRounded sx={{ color: '#e5ad41', fontSize: 19 }} />
                  <Typography sx={{ color: t.primary, fontWeight: 700, fontSize: '1.15rem' }}>{grades.length ? average.toFixed(1) : '—'}</Typography>
                  <Typography variant="caption" sx={{ color: t.muted }}>Điểm TB</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <EmojiEventsRounded sx={{ color: '#e5ad41', fontSize: 19 }} />
                  <Typography sx={{ color: t.primary, fontWeight: 700, fontSize: '1.15rem' }}>{excellentCount}</Typography>
                  <Typography variant="caption" sx={{ color: t.muted }}>Môn Giỏi</Typography>
                </Box>
              </Box>
              <Button size="small" sx={{ mt: 1.25 }} onClick={() => navigate('/student/profile')}>Hồ sơ cá nhân</Button>
            </Box>
          </Card>
          <QuickLinks navigate={navigate} items={[
            { icon: <PersonRounded />, label: 'Hồ sơ cá nhân', path: '/student/profile' },
            { icon: <GradeRounded />, label: 'Bảng điểm', path: '/student/grades' },
            { icon: <ScheduleRounded />, label: 'Thời khóa biểu', path: '/student/schedule' },
          ]} />
        </Grid>
      </Grid>
    </Box>
  );
}

/* ═══════════════════════════════════════════════════════
   TEACHER DASHBOARD
   ═══════════════════════════════════════════════════════ */
function TeacherDashboard({ user, navigate }) {
  const t = useTokens();
  const [profile, setProfile] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, c, s] = await Promise.all([
          teacherService.getProfile(),
          teacherService.getMyClassrooms(),
          teacherService.getMySchedule(),
        ]);
        setProfile(p);
        setClassrooms(c.map(cls => ({ ...cls, isHomeroom: cls.homeroomTeacherId === p.id })));
        setSchedule(s);
      } catch { /* silent */ }
      finally { setLoading(false); }
    })();
  }, []);

  const today = getCurrentDay();
  const todaySchedule = schedule
    .filter(s => s.dayOfWeek === today)
    .sort((a, b) => a.period - b.period);

  const homeroomClass = classrooms.find(c => c.isHomeroom);

  const avatarUrl = profile?.avatarUrl
    ? `http://localhost:8080${profile.avatarUrl}`
    : user?.avatarUrl ? `http://localhost:8080${user.avatarUrl}` : null;

  if (loading) return <DashboardSkeleton />;

  const name = profile?.fullName || user?.fullName;
  const honorific = profile?.gender === 'MALE' ? 'thầy' : profile?.gender === 'FEMALE' ? 'cô' : 'thầy/cô';
  const subjectName = profile?.subjectName || profile?.subject?.subjectName || profile?.subject?.name;

  return (
    <Box>
      <PageHeader
        overline={`${formatToday()} · Giáo viên`}
        title={`Chào ${honorific} ${name || ''}`.trim()}
        subtitle={[
          subjectName ? `Bộ môn ${subjectName}` : null,
          homeroomClass ? `Chủ nhiệm lớp ${homeroomClass.classroomName}` : null,
        ].filter(Boolean).join(' · ') || undefined}
      />

      {/* Số liệu tổng */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Tổng số lớp" value={classrooms.length} note="Lớp chủ nhiệm và giảng dạy" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Tiết hôm nay" value={todaySchedule.length} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Tổng tiết / tuần" value={schedule.length} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Lớp chủ nhiệm"
            value={homeroomClass ? 1 : 0}
            note={homeroomClass ? `Lớp ${homeroomClass.classroomName}` : 'Chưa phân công'}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        {/* ── LEFT: Hồ sơ ── */}
        <Grid size={{ xs: 12, md: 3 }}>
          <ProfileSection
            title="Hồ sơ giáo viên"
            avatarUrl={avatarUrl}
            name={name}
            caption={subjectName ? `Giáo viên · Bộ môn ${subjectName}` : 'Giáo viên'}
            rows={[
              { label: 'Mã GV', value: profile?.teacherCode },
              { label: 'Email', value: profile?.email },
              { label: 'Lớp chủ nhiệm', value: homeroomClass?.classroomName || '—' },
              { label: 'Lớp dạy', value: `${classrooms.length} lớp` },
            ]}
          />
        </Grid>

        {/* ── CENTER: Danh sách lớp ── */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Danh sách lớp" subtitle="Bấm vào một lớp để mở trang tương ứng" noPadding>
            {classrooms.length === 0 ? (
              <EmptyState title="Chưa được phân công lớp" />
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell align="center" sx={{ width: 48 }}>STT</TableCell>
                    <TableCell>Lớp</TableCell>
                    <TableCell align="center" sx={{ width: 130 }}>Vai trò</TableCell>
                    <TableCell sx={{ width: 40 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {classrooms.map((c, i) => (
                    <TableRow key={i} hover sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(c.isHomeroom ? '/teacher/homeroom' : '/teacher/teaching')}>
                      <TableCell align="center" sx={{ color: t.faint }}>{i + 1}</TableCell>
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{c.classroomName}</TableCell>
                      <TableCell align="center">
                        {c.isHomeroom
                          ? <Tag tone="accent">Chủ nhiệm</Tag>
                          : <Tag tone="muted">Giảng dạy</Tag>}
                      </TableCell>
                      <TableCell align="right" sx={{ color: t.faint, py: 0 }}>
                        <ChevronRightRounded sx={{ fontSize: 18, verticalAlign: 'middle' }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
        </Grid>

        {/* ── RIGHT: Lịch dạy hôm nay + Truy cập nhanh ── */}
        <Grid size={{ xs: 12, md: 3 }}>
          <TodaySchedule
            title="Lịch dạy hôm nay"
            today={today}
            items={todaySchedule}
            sundayText="Không có lịch dạy."
            emptyText="Không có tiết dạy"
            showClass
          />
          <QuickLinks navigate={navigate} items={[
            { icon: <PersonRounded />, label: 'Hồ sơ cá nhân', path: '/teacher/profile' },
            { icon: <HomeRounded />, label: 'Lớp chủ nhiệm', path: '/teacher/homeroom' },
            { icon: <ClassRounded />, label: 'Lớp giảng dạy', path: '/teacher/teaching' },
            { icon: <ScheduleRounded />, label: 'Lịch dạy', path: '/teacher/schedule' },
            { icon: <TrendingUpRounded />, label: 'Thống kê', path: '/teacher/statistics' },
          ]} />
        </Grid>
      </Grid>
    </Box>
  );
}

/* ═══════════════════════════════════════════════════════
   ADMIN DASHBOARD
   ═══════════════════════════════════════════════════════ */
function AdminDashboard({ user, navigate }) {
  const t = useTokens();
  const [stats, setStats] = useState({ students: 0, teachers: 0, classrooms: 0, subjects: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [students, teachers, classrooms, subjects] = await Promise.all([
          adminService.getAllStudents(),
          adminService.getAllTeachers(),
          adminService.getAllClassrooms(),
          adminService.getAllSubjects(),
        ]);
        setStats({
          students: students.length, teachers: teachers.length,
          classrooms: classrooms.length, subjects: subjects.length,
        });
      } catch { /* silent */ }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <DashboardSkeleton />;

  const statCards = [
    { value: stats.students, label: 'Học sinh' },
    { value: stats.teachers, label: 'Giáo viên' },
    { value: stats.classrooms, label: 'Lớp học' },
    { value: stats.subjects, label: 'Môn học' },
  ];

  const links = [
    { icon: <PeopleRounded />, label: 'Quản lý Users', desc: 'Xem và quản lý tài khoản', path: '/admin/users' },
    { icon: <SchoolRounded />, label: 'Quản lý Học sinh', desc: 'Phân lớp và theo dõi', path: '/admin/students' },
    { icon: <PersonRounded />, label: 'Quản lý Giáo viên', desc: 'Phân công môn dạy', path: '/admin/teachers' },
    { icon: <ClassRounded />, label: 'Quản lý Lớp học', desc: 'Tạo và sắp xếp lớp', path: '/admin/classrooms' },
    { icon: <BookRounded />, label: 'Quản lý Môn học', desc: 'Thêm và chỉnh sửa môn', path: '/admin/subjects' },
    { icon: <ScheduleRounded />, label: 'Thời khóa biểu', desc: 'Quản lý lịch giảng dạy', path: '/admin/schedules' },
    { icon: <TrendingUpRounded />, label: 'Thống kê', desc: 'Xem biểu đồ và báo cáo', path: '/admin/statistics' },
  ];

  return (
    <Box>
      <PageHeader
        overline={`${formatToday()} · Quản trị`}
        title="Tổng quan nhà trường"
        subtitle={`Quản trị viên: ${user?.fullName || user?.username || '—'}`}
      />

      {/* Số liệu tổng */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {statCards.map((st, i) => (
          <Grid size={{ xs: 6, md: 3 }} key={i}>
            <Stat label={st.label} value={st.value} />
          </Grid>
        ))}
      </Grid>

      {/* Danh mục quản lý */}
      <Section title="Danh mục quản lý" subtitle="Truy cập nhanh các chức năng quản trị" noPadding>
        <Grid container sx={{ width: 'calc(100% + 1px)', mb: '-1px' }}>
          {links.map((f, i) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={i}>
              <Box role="button" tabIndex={0}
                onClick={() => navigate(f.path)}
                onKeyDown={(e) => { if (e.key === 'Enter') navigate(f.path); }}
                sx={{
                  display: 'flex', alignItems: 'center', gap: 1.75, px: 2.5, py: 1.75, height: '100%',
                  cursor: 'pointer', borderBottom: `1px solid ${t.border}`,
                  borderRight: { sm: `1px solid ${t.border}` },
                  '&:hover': { bgcolor: t.subtle },
                  '&:hover .link-label': { color: t.primary },
                }}>
                <Box sx={{ color: t.muted, display: 'flex', '& .MuiSvgIcon-root': { fontSize: 20 } }}>{f.icon}</Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography className="link-label" variant="body2" sx={{ fontWeight: 600, color: t.ink }}>
                    {f.label}
                  </Typography>
                  <Typography variant="caption" sx={{ color: t.muted }}>{f.desc}</Typography>
                </Box>
                <ChevronRightRounded sx={{ color: t.faint, fontSize: 18 }} />
              </Box>
            </Grid>
          ))}
        </Grid>
      </Section>
    </Box>
  );
}

/* ───── Skeleton Loading ───── */
function DashboardSkeleton() {
  return (
    <Box>
      <Skeleton variant="text" width={220} height={20} />
      <Skeleton variant="text" width={360} height={44} sx={{ mb: 3 }} />
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        {[0, 1, 2, 3].map(i => (
          <Grid size={{ xs: 6, md: 3 }} key={i}>
            <Skeleton variant="rounded" height={104} />
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Skeleton variant="rounded" height={320} />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rounded" height={320} />
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Skeleton variant="rounded" height={200} sx={{ mb: 2 }} />
          <Skeleton variant="rounded" height={140} />
        </Grid>
      </Grid>
    </Box>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN EXPORT
   ═══════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (user?.role === 'STUDENT') return <StudentDashboard user={user} navigate={navigate} />;
  if (user?.role === 'TEACHER') return <TeacherDashboard user={user} navigate={navigate} />;
  return <AdminDashboard user={user} navigate={navigate} />;
}
