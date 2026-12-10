import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Avatar, Skeleton,
  Table, TableHead, TableBody, TableRow, TableCell,
} from '@mui/material';
import {
  PeopleRounded, SchoolRounded, PersonRounded, ClassRounded, BookRounded,
  GradeRounded, ScheduleRounded, HomeRounded, ChevronRightRounded,
  TrendingUpRounded,
} from '@mui/icons-material';
import { studentService } from '../services/studentService';
import { teacherService } from '../services/teacherService';
import { adminService } from '../services/adminService';
import { useTokens, gradeColor } from '../theme/tokens';
import { PageHeader, Section, Stat, EmptyState, Tag } from '../components/ui';

/* ───── helpers ───── */
const getGradeLabel = (s) => {
  if (s >= 8) return 'Giỏi';
  if (s >= 6.5) return 'Khá';
  if (s >= 5) return 'Trung bình';
  return 'Yếu';
};
/** Tone (khóa token) theo điểm — cùng ngưỡng với gradeColor. */
const getGradeTone = (s) => {
  if (s >= 8) return 'success';
  if (s >= 6.5) return 'primary';
  if (s >= 5) return 'warning';
  return 'accent';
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

const formatDate = (d) => {
  if (!d) return '—';
  const p = d.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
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
  }, []);

  const today = getCurrentDay();
  const todaySchedule = schedule
    .filter(s => s.dayOfWeek === today)
    .sort((a, b) => a.period - b.period);

  const totalAvg = grades.length > 0
    ? grades.reduce((s, g) => s + (g.averageScore || 0), 0) / grades.length : 0;
  const excellentCount = grades.filter(g => g.averageScore >= 8).length;
  const goodCount = grades.filter(g => g.averageScore >= 6.5 && g.averageScore < 8).length;
  const highest = grades.length > 0
    ? grades.reduce((max, g) => (g.averageScore || 0) > (max.averageScore || 0) ? g : max, grades[0])
    : null;

  const avatarUrl = profile?.avatarUrl
    ? `http://localhost:8080${profile.avatarUrl}`
    : user?.avatarUrl ? `http://localhost:8080${user.avatarUrl}` : null;

  if (loading) return <DashboardSkeleton />;

  const name = profile?.fullName || user?.fullName;

  return (
    <Box>
      <PageHeader
        overline={`${formatToday()} · Học sinh`}
        title={`Chào ${name || 'em'}`}
        subtitle={[
          profile?.classroomName ? `Lớp ${profile.classroomName}` : 'Chưa phân lớp',
          profile?.studentCode ? `Mã HS ${profile.studentCode}` : null,
        ].filter(Boolean).join(' · ')}
      />

      {/* Số liệu tổng */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Điểm trung bình"
            value={grades.length > 0 ? totalAvg.toFixed(2) : '—'}
            tone={grades.length > 0 ? getGradeTone(totalAvg) : 'ink'}
            note={grades.length > 0 ? `Xếp loại: ${getGradeLabel(totalAvg)}` : 'Chưa có điểm'}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Môn Giỏi" value={excellentCount} note="Điểm TB từ 8,0" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Môn Khá" value={goodCount} note="Điểm TB từ 6,5 đến dưới 8,0" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Tổng số môn"
            value={grades.length}
            note={highest ? `Cao nhất: ${highest.averageScore?.toFixed(1)} (${highest.subjectName})` : undefined}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        {/* ── LEFT: Hồ sơ ── */}
        <Grid size={{ xs: 12, md: 3 }}>
          <ProfileSection
            title="Hồ sơ học sinh"
            avatarUrl={avatarUrl}
            name={name}
            caption={profile?.classroomName || 'Chưa phân lớp'}
            rows={[
              { label: 'Mã HS', value: profile?.studentCode },
              { label: 'Email', value: profile?.email },
              { label: 'Ngày sinh', value: formatDate(profile?.dateOfBirth) },
              { label: 'Giới tính', value: profile?.gender === 'MALE' ? 'Nam' : profile?.gender === 'FEMALE' ? 'Nữ' : '—' },
            ]}
          />
        </Grid>

        {/* ── CENTER: Bảng điểm theo môn ── */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Section
            title="Bảng điểm theo môn"
            subtitle="Điểm trung bình môn — bấm vào một dòng để xem chi tiết"
            noPadding
          >
            {grades.length === 0 ? (
              <EmptyState title="Chưa có điểm" hint="Điểm sẽ hiển thị khi giáo viên nhập điểm." />
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell align="center" sx={{ width: 48 }}>STT</TableCell>
                    <TableCell>Môn học</TableCell>
                    <TableCell align="center" sx={{ width: 96 }}>ĐTB môn</TableCell>
                    <TableCell align="center" sx={{ width: 112 }}>Xếp loại</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {grades.map((g, i) => (
                    <TableRow key={i} hover onClick={() => navigate('/student/grades')} sx={{ cursor: 'pointer' }}>
                      <TableCell align="center" sx={{ color: t.faint }}>{i + 1}</TableCell>
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{g.subjectName}</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600, color: gradeColor(g.averageScore, t) }}>
                        {g.averageScore != null ? Number(g.averageScore).toFixed(1) : '—'}
                      </TableCell>
                      <TableCell align="center">
                        {g.averageScore != null
                          ? <Tag tone={getGradeTone(g.averageScore)}>{getGradeLabel(g.averageScore)}</Tag>
                          : <Typography variant="caption" sx={{ color: t.faint }}>Chưa xét</Typography>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
        </Grid>

        {/* ── RIGHT: Lịch hôm nay + Truy cập nhanh ── */}
        <Grid size={{ xs: 12, md: 3 }}>
          <TodaySchedule
            title="Lịch học hôm nay"
            today={today}
            items={todaySchedule}
            sundayText="Không có lịch học."
            emptyText="Không có tiết học"
          />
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
