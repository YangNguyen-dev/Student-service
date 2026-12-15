import { useState, useEffect } from 'react';
import { useAuth } from '../context/useAuth';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Avatar, Skeleton, Card,
  Table, TableHead, TableBody, TableRow, TableCell,
} from '@mui/material';
import {
  PeopleRounded, SchoolRounded, PersonRounded, ClassRounded, BookRounded,
  ScheduleRounded, HomeRounded, ChevronRightRounded,
  TrendingUpRounded, CampaignRounded, MenuBookRounded,
  StarRounded, EmojiEventsRounded, CalendarMonthRounded, DescriptionRounded, BarChartRounded, AssignmentRounded,
} from '@mui/icons-material';
import { studentService } from '../services/studentService';
import { teacherService } from '../services/teacherService';
import { adminService } from '../services/adminService';
import { notificationService } from '../services/notificationService';
import { roomService } from '../services/featureServices';
import { HeroBanner, QuickActionCard, WidgetCard } from './dashboard/DashboardWidgets';
import { useTokens } from '../theme/tokens';
import { SCHOOL_INFO } from '../constants';
import { Section, Stat, EmptyState, Tag } from '../components/ui';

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
/** yyyy-MM-dd theo giờ địa phương. */
const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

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
          {initialOf(name)}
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
const WEEK_DAYS = [
  { key: 'MONDAY', label: 'Thứ 2' }, { key: 'TUESDAY', label: 'Thứ 3' }, { key: 'WEDNESDAY', label: 'Thứ 4' },
  { key: 'THURSDAY', label: 'Thứ 5' }, { key: 'FRIDAY', label: 'Thứ 6' }, { key: 'SATURDAY', label: 'Thứ 7' },
];
const JS_DAY_KEYS = [null, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const CONDUCT_LABELS = { TOT: 'Tốt', KHA: 'Khá', TB: 'Trung bình', YEU: 'Yếu' };
const DOT_COLORS = { URGENT: '#E5484D', IMPORTANT: '#F5A524', NORMAL: '#3B76E1' };

/** Thứ Hai của tuần đang xem (Chủ nhật → tuần kế tiếp). */
function weekStart(now = new Date()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay();
  d.setDate(d.getDate() + (dow === 0 ? 1 : 1 - dow));
  return d;
}
/** Chữ cái đầu của tên (từ cuối trong họ tên tiếng Việt). */
const initialOf = (name) => (name || '?').trim().split(/\s+/).pop()?.charAt(0)?.toUpperCase() || '?';
const ddmm = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
const lessonName = (l) => (l.scheduleType === 'CEREMONY' ? 'Chào cờ' : l.scheduleType === 'HOMEROOM' ? 'Sinh hoạt lớp' : (l.subject || '—'));
const periodLabel = (m) => (m.from === m.to ? `Tiết ${m.from}` : `Tiết ${m.from}-${m.to}`);
const average = (list) => {
  const scores = list.map((g) => g.averageScore).filter((s) => s !== null && s !== undefined);
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
};
/** "Học kỳ 1" + "2025-2026" → { label: "HK1", year: "25-26" } */
const semesterShort = (s) => {
  const n = (s.name || '').match(/\d+/);
  const y = (s.academicYearName || '').match(/(\d{2})(\d{2})\D+(\d{2})(\d{2})/);
  return { label: n ? `HK${n[0]}` : s.name, year: y ? `${y[2]}-${y[4]}` : '' };
};

/** Gộp các tiết liền nhau cùng môn: Toán tiết 1, 2 → "Toán (Tiết 1-2)". */
function mergeLessons(lessons) {
  const out = [];
  [...lessons].sort((a, b) => a.period - b.period).forEach((l) => {
    const name = lessonName(l);
    const last = out[out.length - 1];
    if (last && last.name === name && last.to === l.period - 1) last.to = l.period;
    else out.push({ name, from: l.period, to: l.period, room: l.roomName });
  });
  return out;
}

/** Vòng tròn điểm trung bình (thang 10). */
function ScoreRing({ value, size = 118 }) {
  const t = useTokens();
  const r = 46;
  const c = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value / 10));
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <Box component="svg" viewBox="0 0 110 110" sx={{ width: size, height: size, transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B76E1" />
            <stop offset="100%" stopColor="#22A06B" />
          </linearGradient>
        </defs>
        <circle cx="55" cy="55" r={r} fill="none" stroke={t.isDark ? '#2A3A56' : '#DCE7FB'} strokeWidth="9" />
        <circle cx="55" cy="55" r={r} fill="none" stroke="url(#ring-grad)" strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} />
      </Box>
      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center' }}>
        <Typography sx={{ fontSize: '2rem', fontWeight: 700, color: t.ink, lineHeight: 1 }}>
          {value === null ? '—' : value.toFixed(1)}
        </Typography>
        <Typography sx={{ fontSize: '0.78rem', color: t.muted, mt: 0.5 }}>TBHK</Typography>
      </Box>
    </Box>
  );
}

/** Đường xu hướng điểm trung bình theo học kỳ. */
function TrendChart({ points }) {
  const t = useTokens();
  const valid = points.filter((p) => p.value !== null);
  if (valid.length === 0) {
    return <Typography variant="body2" sx={{ color: t.faint, textAlign: 'center', py: 4 }}>Chưa có điểm các học kỳ</Typography>;
  }
  const W = 170; const H = 124; const padX = 16; const top = 10; const bottom = 84;
  const vals = valid.map((p) => p.value);
  const min = Math.max(0, Math.floor(Math.min(...vals) * 2) / 2 - 0.5);
  const max = Math.min(10, Math.ceil(Math.max(...vals) * 2) / 2 + 0.5);
  const x = (i) => (points.length === 1 ? W / 2 : padX + (i * (W - 2 * padX)) / (points.length - 1));
  const y = (v) => bottom - ((v - min) / (max - min || 1)) * (bottom - top);
  const coords = points.map((p, i) => (p.value === null ? null : [x(i), y(p.value)])).filter(Boolean);
  const line = coords.map(([cx, cy], i) => `${i ? 'L' : 'M'}${cx.toFixed(1)} ${cy.toFixed(1)}`).join(' ');
  const area = coords.length > 1 ? `${line} L${coords[coords.length - 1][0]} ${bottom} L${coords[0][0]} ${bottom} Z` : null;
  return (
    <Box component="svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Điểm trung bình theo học kỳ" sx={{ width: '100%', display: 'block' }}>
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B76E1" stopOpacity=".28" />
          <stop offset="100%" stopColor="#3B76E1" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[top, (top + bottom) / 2, bottom].map((gy) => (
        <line key={gy} x1={padX - 8} x2={W - padX + 8} y1={gy} y2={gy} stroke={t.border} strokeWidth="1" />
      ))}
      {area && <path d={area} fill="url(#trend-fill)" />}
      <path d={line} fill="none" stroke="#3B76E1" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={`${p.label}-${p.year}`}>
          {p.value !== null && (
            <circle cx={x(i)} cy={y(p.value)} r="4.5" fill="#3B76E1" stroke={t.paper} strokeWidth="2">
              <title>{`${p.label} ${p.year}: ${p.value.toFixed(2)}`}</title>
            </circle>
          )}
          <text x={x(i)} y={H - 20} textAnchor="middle" fontSize="11" fontWeight="600" fill={t.muted}>{p.label}</text>
          <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="9.5" fill={t.faint}>{p.year}</text>
        </g>
      ))}
    </Box>
  );
}

function StudentDashboard({ user, navigate }) {
  const t = useTokens();
  const [profile, setProfile] = useState(null);
  const [grades, setGrades] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [conduct, setConduct] = useState(null);
  const [trend, setTrend] = useState([]);
  const [periods, setPeriods] = useState({});
  const [notifications, setNotifications] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [p, g, s] = await Promise.all([
          studentService.getProfile(), studentService.getGrades(), studentService.getSchedule(),
        ]);
        if (!alive) return;
        setProfile(p); setGrades(g || []); setSchedule(s || []);
      } catch { /* hiển thị trạng thái trống */ }
      finally { if (alive) setLoading(false); }
    })();
    notificationService.list({})
      .then((items) => { if (alive) setNotifications(Array.isArray(items) ? items.slice(0, 3) : []); })
      .catch(() => { if (alive) setNotifications([]); });
    studentService.getMyConduct()
      .then((list) => { if (alive) setConduct(Array.isArray(list) && list.length ? list[0] : null); })
      .catch(() => {});
    roomService.periods()
      .then((list) => { if (alive) setPeriods(Object.fromEntries((list || []).map((pd) => [pd.periodNumber, String(pd.startTime).slice(0, 5)]))); })
      .catch(() => {});
    // Điểm trung bình các học kỳ đã/đang học (tối đa 4 kỳ gần nhất)
    studentService.getSemesters().then(async (sems) => {
      const today = isoToday();
      const list = (sems || [])
        .filter((s) => s.isCurrent || (s.startDate && s.startDate <= today))
        .sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')) || a.id - b.id)
        .slice(-4);
      const results = await Promise.all(list.map((s) => studentService.getGrades(s.id).catch(() => [])));
      if (alive) setTrend(list.map((s, i) => ({ ...semesterShort(s), value: average(results[i] || []) })));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (loading) return <DashboardSkeleton />;

  const name = profile?.fullName || user?.fullName || user?.username;
  const avatarUrl = profile?.avatarUrl ? `/api${profile.avatarUrl}` : user?.avatarUrl ? `/api${user.avatarUrl}` : null;
  const avg = average(grades);
  const conductLabel = conduct ? (CONDUCT_LABELS[conduct.rating] || conduct.rating) : null;
  const known = trend.filter((p) => p.value !== null);
  const delta = known.length >= 2 ? known[known.length - 1].value - known[known.length - 2].value : null;

  // Thời khóa biểu tuần: Thứ 2 → Thứ 6 (+ Thứ 7 nếu có tiết)
  const monday = weekStart();
  const todayKey = JS_DAY_KEYS[new Date().getDay()];
  const weekRows = WEEK_DAYS
    .map((d, i) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + i);
      const lessons = schedule.filter((l) => l.dayOfWeek === d.key);
      return {
        ...d, date,
        morning: mergeLessons(lessons.filter((l) => l.period <= 5)),
        afternoon: mergeLessons(lessons.filter((l) => l.period > 5)),
        count: lessons.length,
      };
    })
    .filter((r) => r.key !== 'SATURDAY' || r.count > 0);

  // Tiết học sắp tới: 3 buổi học gần nhất kể từ bây giờ
  const now = new Date();
  const nowHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const upcoming = [];
  for (let offset = 0; offset < 8 && upcoming.length < 3; offset += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const key = JS_DAY_KEYS[date.getDay()];
    if (!key) continue;
    mergeLessons(schedule.filter((l) => l.dayOfWeek === key)).forEach((m) => {
      const start = periods[m.from];
      if (offset === 0 && (start ? start <= nowHm : true)) return;
      if (upcoming.length < 3) upcoming.push({ ...m, offset, date, start });
    });
  }
  const whenLabel = (u) => {
    const day = u.offset === 0 ? 'Hôm nay' : u.offset === 1 ? 'Ngày mai'
      : `${WEEK_DAYS.find((d) => d.key === JS_DAY_KEYS[u.date.getDay()])?.label} (${ddmm(u.date)})`;
    return u.start ? `${day}, ${u.start}` : day;
  };

  const actions = [
    { verb: 'Xem', title: 'Thời khóa biểu', icon: <CalendarMonthRounded />, color: '#3B6FE0', tint: '#E7EFFF', path: '/student/schedule' },
    { verb: 'Xem', title: 'Điểm số', icon: <EmojiEventsRounded />, color: '#8B4FD8', tint: '#F1E9FF', path: '/student/grades' },
    { verb: 'Gửi', title: 'Đơn nghỉ phép', icon: <DescriptionRounded />, color: '#1E9E63', tint: '#E3F6EC', path: '/student/leave' },
    { verb: 'Xem', title: 'Thông báo', icon: <CampaignRounded />, color: '#F08A24', tint: '#FFF0E1', path: '/notifications' },
  ];

  return (
    <Box sx={{ display: 'grid', gap: 2.5 }}>
      <HeroBanner />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
        {actions.map((a) => <QuickActionCard key={a.title} {...a} onClick={() => navigate(a.path)} />)}
      </Box>

      <Box sx={{
        display: 'grid', gap: 2, alignItems: 'start',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1.12fr) minmax(0, 1fr) minmax(0, .72fr)' },
      }}>
        {/* ── Thời khóa biểu tuần ── */}
        <WidgetCard icon={<CalendarMonthRounded />} title="Thời khóa biểu tuần" actionLabel="Xem chi tiết"
          onAction={() => navigate('/student/schedule')} sx={{ height: '100%' }}>
          {schedule.length === 0 ? (
            <EmptyState title="Chưa có thời khóa biểu" hint="Lớp của bạn chưa được xếp lịch học kỳ này." sx={{ py: 4 }} />
          ) : (
            <Box sx={{ border: `1px solid ${t.border}`, borderRadius: 2, overflow: 'hidden' }}>
              <Table size="small" sx={{
                tableLayout: 'fixed',
                '& th, & td': { borderRight: `1px solid ${t.border}` },
                '& th:last-of-type, & td:last-of-type': { borderRight: 0 },
                '& th': { py: 1.5, fontSize: '0.92rem', color: t.ink },
                '& td': { py: 1.25, px: { xs: 1, sm: 2 }, verticalAlign: 'middle', fontSize: '0.9rem' },
                '& td .MuiTypography-root': { fontSize: { xs: '0.8rem', sm: '0.875rem' } },
              }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: '28%' }}>Thứ</TableCell>
                    <TableCell>Buổi sáng</TableCell>
                    <TableCell>Buổi chiều</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {weekRows.map((r) => {
                    const isToday = r.key === todayKey;
                    return (
                      <TableRow key={r.key} sx={isToday ? { backgroundColor: t.primarySoft } : undefined}>
                        <TableCell sx={{ color: t.primary, fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {r.label} ({ddmm(r.date)})
                        </TableCell>
                        {[r.morning, r.afternoon].map((session, i) => (
                          <TableCell key={i}>
                            {session.length ? session.map((m) => (
                              <Typography key={`${m.name}-${m.from}`} variant="body2" sx={{ color: t.ink, lineHeight: 1.6 }}>
                                {m.name} ({periodLabel(m)})
                              </Typography>
                            )) : <Typography variant="body2" sx={{ color: t.faint }}>—</Typography>}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Box>
          )}
        </WidgetCard>

        {/* ── Thông báo + Tổng quan học tập ── */}
        <Box sx={{ display: 'grid', gap: 2 }}>
          <WidgetCard icon={<CampaignRounded />} title="Thông báo mới nhất" actionLabel="Xem tất cả"
            onAction={() => navigate('/notifications')} noPadding>
            {notifications === null ? (
              <Box sx={{ px: 2.5, pb: 2 }}><Skeleton height={140} /></Box>
            ) : notifications.length === 0 ? (
              <EmptyState title="Chưa có thông báo mới" sx={{ py: 3 }} />
            ) : notifications.map((n, i) => (
              <Box key={n.notificationId} role="button" tabIndex={0}
                onClick={() => navigate(n.announcementId ? `/notifications/${n.notificationId}` : (n.link || '/notifications'))}
                sx={{
                  display: 'flex', gap: 1.5, mx: 2.5, py: 1.5, cursor: 'pointer',
                  borderTop: i ? `1px solid ${t.border}` : 'none',
                  '&:hover .notif-title': { color: t.primary },
                }}>
                <Box sx={{ width: 10, height: 10, mt: 0.75, borderRadius: '50%', flexShrink: 0, backgroundColor: DOT_COLORS[n.priority] || DOT_COLORS.NORMAL }} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
                    <Typography className="notif-title" sx={{ flex: 1, minWidth: 0, color: t.ink, fontWeight: n.isRead ? 500 : 700, fontSize: '0.92rem' }} noWrap>
                      {n.title}
                    </Typography>
                    <Typography variant="caption" sx={{ color: t.muted, whiteSpace: 'nowrap' }}>{formatRelativeTime(n.createdAt)}</Typography>
                  </Box>
                  <Typography variant="body2" noWrap sx={{ color: t.muted, mt: 0.25 }}>
                    {n.message || n.senderName || 'Thông báo từ nhà trường'}
                  </Typography>
                </Box>
              </Box>
            ))}
            <Box sx={{ height: 8 }} />
          </WidgetCard>

          <WidgetCard icon={<BarChartRounded />} title="Tổng quan học tập" actionLabel="Xem chi tiết" onAction={() => navigate('/student/grades')}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'auto auto minmax(140px, 1fr)' }, gap: 1.75, alignItems: 'center', justifyItems: { xs: 'center', sm: 'start' } }}>
              <ScoreRing value={avg} />
              <Box sx={{ display: 'grid', gap: 1.25, '& .MuiTypography-root': { whiteSpace: 'nowrap' } }}>
                <Typography variant="body2" sx={{ color: t.ink }}>
                  Xếp loại: <b>{avg === null ? '—' : getGradeLabel(avg)}</b>
                  {delta !== null && Math.abs(delta) >= 0.01 && (
                    <Box component="span" sx={{ ml: 1, color: delta > 0 ? t.success : t.error, fontWeight: 600 }}>
                      {delta > 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}
                    </Box>
                  )}
                </Typography>
                <Typography variant="body2" sx={{ color: t.ink }}>Hạnh kiểm: <b>{conductLabel || '—'}</b></Typography>
                <Typography variant="body2" sx={{ color: t.ink }}>Số môn: <b>{grades.length}</b></Typography>
              </Box>
              <Box sx={{ width: '100%', maxWidth: 260, justifySelf: 'stretch' }}><TrendChart points={trend} /></Box>
            </Box>
          </WidgetCard>
        </Box>

        {/* ── Hồ sơ + Tiết học sắp tới ── */}
        <Box sx={{ display: 'grid', gap: 2, gridColumn: { md: '1 / -1', lg: 'auto' }, gridTemplateColumns: { md: 'repeat(2, minmax(0, 1fr))', lg: '1fr' } }}>
          <Card sx={{ borderRadius: 3, overflow: 'hidden' }}>
            <Box sx={{
              height: 132, position: 'relative',
              background: `linear-gradient(180deg, rgba(255,255,255,0) 55%, ${t.paper} 100%), url(${SCHOOL_INFO.photo}) center 35% / cover`,
            }}>
              <Avatar src={avatarUrl || undefined} alt={name} sx={{
                position: 'absolute', left: '50%', bottom: -44, transform: 'translateX(-50%)',
                width: 112, height: 112, border: `4px solid ${t.paper}`, boxShadow: '0 6px 18px rgba(20,40,80,.18)',
                bgcolor: t.primarySoft, color: t.primary, fontSize: '2.4rem',
              }}>{initialOf(name)}</Avatar>
            </Box>
            <Box sx={{ pt: 6.5, pb: 2.25, px: 2, textAlign: 'center' }}>
              <Typography sx={{ color: t.ink, fontWeight: 700, fontSize: '1.15rem' }}>{name}</Typography>
              <Typography variant="body2" sx={{ color: t.muted, mt: 0.25 }}>
                {profile?.classroomName ? `Lớp ${profile.classroomName}` : 'Chưa xếp lớp'}
              </Typography>
              <Typography variant="body2" sx={{ color: t.ink, fontStyle: 'italic', mt: 0.75 }}>“Học tốt - Rèn luyện tốt”</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', mt: 2 }}>
                {[
                  { icon: <MenuBookRounded sx={{ color: '#3B76E1' }} />, value: grades.length, label: 'Môn học' },
                  { icon: <StarRounded sx={{ color: '#F5B82E' }} />, value: avg === null ? '—' : avg.toFixed(1), label: 'TBHK' },
                  { icon: <EmojiEventsRounded sx={{ color: '#F5A524' }} />, value: conductLabel || '—', label: 'Hạnh kiểm' },
                ].map((s, i) => (
                  <Box key={s.label} sx={{ borderLeft: i ? `1px solid ${t.border}` : 'none', px: 0.5 }}>
                    {s.icon}
                    <Typography sx={{ color: t.ink, fontWeight: 700, fontSize: '1.1rem', lineHeight: 1.3 }}>{s.value}</Typography>
                    <Typography variant="caption" sx={{ color: t.muted }}>{s.label}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Card>

          <WidgetCard icon={<AssignmentRounded />} title="Tiết học sắp tới" actionLabel="Xem tất cả" onAction={() => navigate('/student/schedule')}>
            {upcoming.length === 0 ? (
              <Typography variant="body2" sx={{ color: t.faint }}>Không có tiết học trong tuần tới.</Typography>
            ) : upcoming.map((u, i) => (
              <Box key={`${u.offset}-${u.from}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, py: 0.9 }}>
                <Box sx={{ width: 10, height: 10, borderRadius: '50%', flexShrink: 0, backgroundColor: ['#E5484D', '#F5A524', '#3B76E1'][i] }} />
                <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0, color: t.ink }}>
                  {u.name} <Box component="span" sx={{ color: t.muted }}>· {periodLabel(u)}</Box>
                </Typography>
                <Typography variant="body2" sx={{ color: '#D93D42', whiteSpace: 'nowrap', fontSize: '0.84rem' }}>{whenLabel(u)}</Typography>
              </Box>
            ))}
          </WidgetCard>
        </Box>
      </Box>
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
    ? `/api${profile.avatarUrl}`
    : user?.avatarUrl ? `/api${user.avatarUrl}` : null;

  if (loading) return <DashboardSkeleton />;

  const name = profile?.fullName || user?.fullName;
  const honorific = profile?.gender === 'MALE' ? 'thầy' : profile?.gender === 'FEMALE' ? 'cô' : 'thầy/cô';
  const subjectName = profile?.subjectName || profile?.subject?.subjectName || profile?.subject?.name;

  return (
    <Box>
      <Box sx={{ mb: 2.5 }}>
        <HeroBanner
          title={`Chào ${honorific} ${name || ''}!`.replace(' !', '!')}
          subtitle={[
            formatToday(),
            subjectName ? `Bộ môn ${subjectName}` : null,
            homeroomClass ? `Chủ nhiệm lớp ${homeroomClass.classroomName}` : null,
          ].filter(Boolean).join(' · ')}
        />
      </Box>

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
      <Box sx={{ mb: 2.5 }}>
        <HeroBanner title="Tổng quan nhà trường" subtitle={`${formatToday()} · Quản trị viên ${user?.fullName || user?.username || ''}`.trim()} />
      </Box>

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
