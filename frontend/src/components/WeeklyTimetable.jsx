import { useMemo, useState } from 'react';
import {
  Box, Button, ButtonBase, IconButton, Tab, Tabs, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import {
  ChevronLeftRounded, ChevronRightRounded, WbSunnyOutlined, WbTwilightOutlined, MeetingRoomOutlined,
  PersonOutlineRounded, GroupsOutlined, FlagOutlined,
} from '@mui/icons-material';
import { useTokens } from '../theme/tokens';

/** Thời khóa biểu tuần dùng chung cho học sinh và giáo viên. */

const DAYS = [
  { key: 'MONDAY', label: 'Thứ 2' }, { key: 'TUESDAY', label: 'Thứ 3' }, { key: 'WEDNESDAY', label: 'Thứ 4' },
  { key: 'THURSDAY', label: 'Thứ 5' }, { key: 'FRIDAY', label: 'Thứ 6' }, { key: 'SATURDAY', label: 'Thứ 7' },
];
const JS_DAY = [null, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
/** Giờ tiết mặc định (khi chưa tải được khung giờ của trường). */
const DEFAULT_TIMES = {
  1: ['07:00', '07:45'], 2: ['07:50', '08:35'], 3: ['08:55', '09:40'], 4: ['09:45', '10:30'], 5: ['10:35', '11:20'],
  6: ['13:00', '13:45'], 7: ['13:50', '14:35'], 8: ['14:55', '15:40'], 9: ['15:45', '16:30'], 10: ['16:35', '17:20'],
};
/** Bảng màu theo môn: [màu chính, nền nhạt, nền tối]. */
const PALETTE = [
  ['#3B6FE0', '#EAF1FF', '#22324F'], ['#8B4FD8', '#F3ECFF', '#33294A'], ['#1E9E63', '#E5F6EE', '#1F3A31'],
  ['#E08A1E', '#FFF2E3', '#3E3221'], ['#D9468F', '#FDEBF4', '#40253A'], ['#0F9AA8', '#E2F6F8', '#1D3A3F'],
  ['#5B5FE0', '#ECEDFF', '#27294A'], ['#C2410C', '#FDEEE6', '#3F2A22'], ['#2F855A', '#E9F5EE', '#213A2E'],
  ['#B7791F', '#FBF3E2', '#3B3322'],
];
const SPECIAL = { CEREMONY: 'Chào cờ', HOMEROOM: 'Sinh hoạt lớp' };

const pad = (n) => String(n).padStart(2, '0');
const ddmm = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const lessonName = (l) => SPECIAL[l.scheduleType] || l.subject || '—';
function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const dow = d.getDay();
  d.setDate(d.getDate() + (dow === 0 ? 1 : 1 - dow));
  return d;
}

/** Gộp các tiết liền nhau giống nhau (cùng môn, lớp, phòng, giáo viên) trong cùng buổi. */
function mergeDay(lessons) {
  const out = [];
  [...lessons].sort((a, b) => a.period - b.period).forEach((l) => {
    const name = lessonName(l);
    const last = out[out.length - 1];
    const sameSession = last && (last.to <= 5) === (l.period <= 5);
    if (last && sameSession && last.name === name && last.to === l.period - 1
      && last.classroomName === l.classroomName && last.roomName === l.roomName && last.teacherName === l.teacherName) {
      last.to = l.period;
    } else {
      out.push({ ...l, name, from: l.period, to: l.period, special: !!SPECIAL[l.scheduleType] });
    }
  });
  return out;
}

/**
 * lessons: ScheduleResponse[] · mode: 'student' (hiện giáo viên) | 'teacher' (hiện lớp)
 * periods: { [số tiết]: [giờ bắt đầu, giờ kết thúc] } (tùy chọn)
 */
export default function WeeklyTimetable({ lessons, mode = 'student', periods }) {
  const t = useTokens();
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('md'));
  const [weekOffset, setWeekOffset] = useState(0);
  const todayKey = JS_DAY[new Date().getDay()];
  const [mobileDay, setMobileDay] = useState(todayKey || 'MONDAY');
  const times = { ...DEFAULT_TIMES, ...(periods || {}) };

  // Màu ổn định: học sinh theo môn, giáo viên theo lớp (GV thường dạy một môn cho nhiều lớp)
  const keyOf = (l) => (mode === 'teacher' && l.classroomName ? `Lớp ${l.classroomName}` : lessonName(l));
  const keys = [...new Set(lessons.filter((l) => !SPECIAL[l.scheduleType]).map(keyOf))].sort((a, b) => a.localeCompare(b, 'vi'));
  const colorOf = (l) => (l.special ? ['#64748B', '#F1F5F9', '#2A3445'] : PALETTE[Math.max(0, keys.indexOf(keyOf(l))) % PALETTE.length]);

  const byDay = useMemo(() => Object.fromEntries(DAYS.map((d) => [d.key, mergeDay(lessons.filter((l) => l.dayOfWeek === d.key))])), [lessons]);
  // buổi chiều: chỉ hiện tới tiết cuối cùng có lịch
  const lastAfternoon = Math.max(0, ...lessons.filter((l) => l.period > 5).map((l) => l.period));
  const monday = mondayOf(new Date());
  monday.setDate(monday.getDate() + weekOffset * 7);
  const dateOf = (i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; };
  const isCurrentWeek = weekOffset === 0;
  const now = new Date();
  const nowHm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const isOngoing = (dayKey, m) => isCurrentWeek && dayKey === todayKey
    && times[m.from]?.[0] <= nowHm && nowHm <= times[m.to]?.[1];

  const legend = keys.map((name, i) => ({
    name, color: PALETTE[i % PALETTE.length][0],
    count: lessons.filter((l) => !SPECIAL[l.scheduleType] && keyOf(l) === name).length,
  }));

  const weekLabel = `${ddmm(dateOf(0))} – ${ddmm(dateOf(5))}/${dateOf(5).getFullYear()}`;

  const lessonCard = (dayKey, m, { tall = false } = {}) => {
    const [main, tint, darkTint] = colorOf(m);
    const ongoing = isOngoing(dayKey, m);
    const periodText = m.from === m.to ? `Tiết ${m.from}` : `Tiết ${m.from}-${m.to}`;
    const timeText = times[m.from] && times[m.to] ? `${times[m.from][0]} – ${times[m.to][1]}` : '';
    const who = mode === 'teacher'
      ? (m.scheduleType === 'CEREMONY' ? 'Toàn trường' : m.classroomName && `Lớp ${m.classroomName}`)
      : (m.scheduleType === 'CEREMONY' ? 'Toàn trường' : m.teacherName);
    return (
      <Tooltip arrow placement="top" title={[m.name, periodText, timeText, who, m.roomName && `Phòng ${m.roomName}`].filter(Boolean).join(' · ')}>
        <Box sx={{
          height: '100%', minHeight: tall ? 0 : 64, boxSizing: 'border-box', borderRadius: 2.5, px: 1.25, py: 1,
          display: 'flex', flexDirection: 'column', gap: 0.35, overflow: 'hidden', position: 'relative',
          backgroundColor: t.isDark ? darkTint : tint, borderLeft: `4px solid ${main}`,
          ...(m.special ? { backgroundImage: `repeating-linear-gradient(135deg, transparent 0 8px, ${t.isDark ? 'rgba(255,255,255,.03)' : 'rgba(100,116,139,.06)'} 8px 16px)` } : {}),
          boxShadow: ongoing ? `0 0 0 2px ${main}, 0 8px 18px rgba(30,58,98,.18)` : 'none',
          transition: 'transform .15s ease, box-shadow .15s ease',
          '&:hover': { transform: 'translateY(-1px)', boxShadow: ongoing ? `0 0 0 2px ${main}, 0 8px 18px rgba(30,58,98,.18)` : '0 6px 14px rgba(30,58,98,.12)' },
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {m.special && <FlagOutlined sx={{ fontSize: 15, color: main }} />}
            <Typography noWrap sx={{ fontWeight: 700, fontSize: '0.88rem', color: t.isDark ? '#fff' : main, flex: 1, minWidth: 0 }}>
              {m.name}
            </Typography>
            {ongoing && (
              <Box component="span" sx={{ px: 0.75, py: 0.1, borderRadius: 9, fontSize: '0.62rem', fontWeight: 700, color: '#fff', backgroundColor: main, whiteSpace: 'nowrap' }}>
                Đang học
              </Box>
            )}
          </Box>
          <Typography noWrap sx={{ fontSize: '0.74rem', color: t.muted }}>{periodText}{timeText && ` · ${timeText}`}</Typography>
          {(who || m.roomName) && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 'auto', pt: 0.25 }}>
              {who && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, minWidth: 0, color: t.ink }}>
                  {mode === 'teacher' ? <GroupsOutlined sx={{ fontSize: 14 }} /> : <PersonOutlineRounded sx={{ fontSize: 14 }} />}
                  <Typography noWrap sx={{ fontSize: '0.74rem' }}>{who}</Typography>
                </Box>
              )}
              {m.roomName && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, color: main }}>
                  <MeetingRoomOutlined sx={{ fontSize: 14 }} />
                  <Typography noWrap sx={{ fontSize: '0.74rem', fontWeight: 600 }}>{m.roomName}</Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>
      </Tooltip>
    );
  };

  const toolbar = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', px: 2.5, pt: 2.25, pb: 1.75 }}>
      <Typography component="h2" sx={{ fontWeight: 700, fontSize: '1.08rem', color: t.ink, mr: 'auto', width: { xs: '100%', md: 'auto' } }}>
        Lịch {mode === 'teacher' ? 'dạy' : 'học'} trong tuần
      </Typography>
      <IconButton size="small" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Tuần trước"
        sx={{ border: `1px solid ${t.border}`, borderRadius: '50%' }}><ChevronLeftRounded fontSize="small" /></IconButton>
      <Typography className="tabular" sx={{ fontWeight: 600, fontSize: '0.9rem', color: t.ink, minWidth: { xs: 0, sm: 150 }, flex: { xs: 1, md: 'none' }, textAlign: 'center' }}>
        {weekLabel}
      </Typography>
      <IconButton size="small" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Tuần sau"
        sx={{ border: `1px solid ${t.border}`, borderRadius: '50%' }}><ChevronRightRounded fontSize="small" /></IconButton>
      <Button size="small" variant={weekOffset === 0 ? 'contained' : 'outlined'} onClick={() => setWeekOffset(0)} sx={{ borderRadius: 99, ml: 0.5 }}>
        Tuần này
      </Button>
    </Box>
  );

  const legendBar = legend.length > 0 && !compact && (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, px: 2.5, pb: 2 }}>
      {legend.map((s) => (
        <Box key={s.name} sx={{
          display: 'inline-flex', alignItems: 'center', gap: 0.75, px: 1.25, py: 0.4, borderRadius: 99,
          border: `1px solid ${t.border}`, fontSize: '0.78rem', color: t.ink,
        }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: s.color }} />
          {s.name}
          <Box component="span" sx={{ color: t.muted }}>· {s.count} tiết</Box>
        </Box>
      ))}
    </Box>
  );

  if (lessons.length === 0) {
    return (
      <Box sx={{ borderRadius: 4, backgroundColor: t.paper, border: `1px solid ${t.border}`, py: 7, textAlign: 'center' }}>
        <Typography sx={{ color: t.muted, fontWeight: 500 }}>Chưa có thời khóa biểu cho học kỳ này</Typography>
        <Typography variant="body2" sx={{ color: t.faint, mt: 0.5 }}>Lịch sẽ hiển thị khi nhà trường xếp thời khóa biểu.</Typography>
      </Box>
    );
  }

  const card = (children) => (
    <Box sx={{
      borderRadius: 4, backgroundColor: t.paper, border: `1px solid ${t.border}`, overflow: 'hidden',
      boxShadow: t.isDark ? 'none' : '0 6px 22px rgba(34,66,111,.07)',
    }}>
      {toolbar}
      {legendBar}
      {children}
    </Box>
  );

  // ── Điện thoại: chọn thứ, danh sách tiết ──
  if (compact) {
    const idx = DAYS.findIndex((d) => d.key === mobileDay);
    const list = byDay[mobileDay] || [];
    return card(
      <Box sx={{ pb: 2 }}>
        <Tabs value={mobileDay} onChange={(_, v) => setMobileDay(v)} variant="scrollable" sx={{ px: 1.5, mb: 1.5 }}>
          {DAYS.map((d, i) => (
            <Tab key={d.key} value={d.key} sx={{ minWidth: 64, py: 1 }} label={
              <Box sx={{ lineHeight: 1.2 }}>
                <Box sx={{ fontWeight: 700 }}>{d.label}{d.key === todayKey && isCurrentWeek ? ' •' : ''}</Box>
                <Box sx={{ fontSize: '0.72rem', color: t.muted }}>{ddmm(dateOf(i))}</Box>
              </Box>
            } />
          ))}
        </Tabs>
        <Box sx={{ px: 2, display: 'grid', gap: 1.25 }}>
          {list.length === 0
            ? <Typography sx={{ color: t.faint, textAlign: 'center', py: 4 }}>Không có tiết {mode === 'teacher' ? 'dạy' : 'học'} vào {DAYS[idx]?.label}.</Typography>
            : list.map((m) => <Box key={`${m.from}-${m.name}`}>{lessonCard(mobileDay, m)}</Box>)}
        </Box>
      </Box>,
    );
  }

  // ── Desktop: lưới tiết × thứ, tiết liền nhau gộp thành khối cao ──
  const sessions = [{ key: 'morning', label: 'Buổi sáng', icon: <WbSunnyOutlined />, periods: [1, 2, 3, 4, 5] }];
  if (lastAfternoon) {
    sessions.push({
      key: 'afternoon', label: 'Buổi chiều', icon: <WbTwilightOutlined />,
      periods: Array.from({ length: lastAfternoon - 5 }, (_, i) => i + 6),
    });
  }
  const rowOf = {}; // tiết → dòng lưới
  let row = 2;
  const sessionRows = sessions.map((s) => {
    const labelRow = row++;
    s.periods.forEach((p) => { rowOf[p] = row++; });
    return { ...s, labelRow };
  });
  const ROW_H = 76;

  return card(
    <Box sx={{ overflowX: 'auto', px: 2.5, pb: 2.5 }}>
      <Box sx={{
        display: 'grid', minWidth: 900, columnGap: 1, rowGap: 1,
        gridTemplateColumns: `96px repeat(${DAYS.length}, minmax(120px, 1fr))`,
        gridTemplateRows: `auto ${sessionRows.map((s) => `30px repeat(${s.periods.length}, ${ROW_H}px)`).join(' ')}`,
      }}>
        {/* đầu cột */}
        <Box sx={{ gridRow: 1, gridColumn: 1 }} />
        {DAYS.map((d, i) => {
          const isToday = isCurrentWeek && d.key === todayKey;
          return (
            <Box key={d.key} sx={{
              gridRow: 1, gridColumn: i + 2, textAlign: 'center', py: 1, borderRadius: 3,
              color: isToday ? '#fff' : t.ink,
              background: isToday ? 'linear-gradient(100deg, #3567C4 0%, #2C59AE 100%)' : (t.isDark ? t.subtle : '#F5F8FD'),
              boxShadow: isToday ? '0 6px 14px rgba(44,89,174,.28)' : 'none',
            }}>
              <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.3 }}>{d.label}</Typography>
              <Typography className="tabular" sx={{ fontSize: '0.75rem', opacity: isToday ? 0.9 : 0.65 }}>
                {ddmm(dateOf(i))}{isToday ? ' · Hôm nay' : ''}
              </Typography>
            </Box>
          );
        })}

        {/* cột hôm nay nền nhạt */}
        {isCurrentWeek && todayKey && (
          <Box sx={{
            gridColumn: DAYS.findIndex((d) => d.key === todayKey) + 2, gridRow: `2 / ${row}`,
            borderRadius: 3, backgroundColor: t.isDark ? 'rgba(157,186,231,.06)' : 'rgba(59,111,224,.05)', zIndex: 0,
          }} />
        )}

        {sessionRows.map((s) => (
          <Box key={s.key} sx={{ display: 'contents' }}>
            <Box sx={{
              gridRow: s.labelRow, gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 1,
              color: t.muted, '& .MuiSvgIcon-root': { fontSize: 18, color: s.key === 'morning' ? '#F5A524' : '#E07A3A' },
            }}>
              {s.icon}
              <Typography sx={{ fontWeight: 700, fontSize: '0.8rem', letterSpacing: '.04em', textTransform: 'uppercase' }}>{s.label}</Typography>
              <Box sx={{ flex: 1, height: '1px', backgroundColor: t.border }} />
            </Box>
            {s.periods.map((p) => (
              <Box key={p} sx={{ gridRow: rowOf[p], gridColumn: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', pl: 0.5 }}>
                <Typography sx={{ fontWeight: 700, fontSize: '0.88rem', color: t.ink }}>Tiết {p}</Typography>
                <Typography className="tabular" sx={{ fontSize: '0.72rem', color: t.faint }}>
                  {times[p] ? `${times[p][0]} – ${times[p][1]}` : ''}
                </Typography>
              </Box>
            ))}
          </Box>
        ))}

        {/* ô trống + khối tiết học */}
        {DAYS.map((d, i) => {
          const blocks = byDay[d.key] || [];
          const covered = new Set(blocks.flatMap((m) => Array.from({ length: m.to - m.from + 1 }, (_, k) => m.from + k)));
          return (
            <Box key={d.key} sx={{ display: 'contents' }}>
              {Object.keys(rowOf).map(Number).filter((p) => !covered.has(p)).map((p) => (
                <Box key={`e-${p}`} sx={{
                  gridRow: rowOf[p], gridColumn: i + 2, borderRadius: 2.5, zIndex: 1,
                  border: `1px dashed ${t.isDark ? t.border : '#DFE7F2'}`,
                }} />
              ))}
              {blocks.map((m) => (
                <Box key={`${m.from}-${m.name}`} sx={{ gridRow: `${rowOf[m.from]} / ${rowOf[m.to] + 1}`, gridColumn: i + 2, zIndex: 2, minWidth: 0 }}>
                  {lessonCard(d.key, m, { tall: true })}
                </Box>
              ))}
            </Box>
          );
        })}
      </Box>
    </Box>,
  );
}

/** Thẻ "tiết kế tiếp" dùng cho dải số liệu (trả về null nếu không còn tiết trong 7 ngày). */
export function NextLessonButton({ lessons, periods, onClick, mode = 'student' }) {
  const times = { ...DEFAULT_TIMES, ...(periods || {}) };
  const now = new Date();
  const nowHm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  let next = null;
  for (let off = 0; off < 8 && !next; off += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + off);
    const key = JS_DAY[d.getDay()];
    if (!key) continue;
    const found = mergeDay(lessons.filter((l) => l.dayOfWeek === key)).find((m) => off > 0 || (times[m.from]?.[0] || '00:00') > nowHm);
    if (found) next = { ...found, off, date: d };
  }
  const when = next && (next.off === 0 ? 'Hôm nay' : next.off === 1 ? 'Ngày mai'
    : `${DAYS.find((x) => x.key === JS_DAY[next.date.getDay()])?.label} (${ddmm(next.date)})`);
  return (
    <ButtonBase onClick={onClick} sx={{ width: '100%', height: '100%', textAlign: 'left', borderRadius: 4 }}>
      <Box sx={{
        width: '100%', height: '100%', p: 2.25, borderRadius: 4, color: '#fff',
        background: 'linear-gradient(110deg, #1E4F8F 0%, #2E6CB7 60%, #4E8BCF 100%)',
        boxShadow: '0 10px 24px rgba(28,64,120,.22)',
      }}>
        <Typography sx={{ fontSize: '0.84rem', opacity: 0.85 }}>Tiết kế tiếp</Typography>
        {next ? (
          <>
            <Typography noWrap sx={{ fontWeight: 700, fontSize: '1.3rem', lineHeight: 1.3, mt: 0.25 }}>{next.name}</Typography>
            <Typography noWrap sx={{ fontSize: '0.8rem', opacity: 0.9 }}>
              {when} · {times[next.from]?.[0] || `Tiết ${next.from}`}{mode === 'teacher' && next.classroomName ? ` · Lớp ${next.classroomName}` : ''}{next.roomName ? ` · P. ${next.roomName}` : ''}
            </Typography>
          </>
        ) : (
          <Typography sx={{ fontWeight: 600, mt: 0.5 }}>Không có tiết nào trong 7 ngày tới</Typography>
        )}
      </Box>
    </ButtonBase>
  );
}
