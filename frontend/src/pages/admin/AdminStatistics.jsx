import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import {
<<<<<<< HEAD
  Box, Typography, Card, CardContent, Avatar, CircularProgress, Alert,
  useTheme, FormControl, InputLabel, Select, MenuItem,
} from '@mui/material';
import {
  PeopleRounded, SchoolRounded, PersonRounded, ClassRounded, BookRounded,
  TrendingUpRounded, ScheduleRounded, FilterListRounded,
} from '@mui/icons-material';
import {
=======
  Box, Typography, Grid, CircularProgress, Alert,
  FormControl, InputLabel, Select, MenuItem,
} from '@mui/material';
import {
>>>>>>> code/unittest
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Section, Stat, EmptyState } from '../../components/ui';
import PageIcon from '@mui/icons-material/InsightsOutlined';

export default function AdminStatistics() {
  const t = useTokens();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [counts, setCounts] = useState({ users: 0, students: 0, teachers: 0, classrooms: 0, subjects: 0 });
  const [classStudentData, setClassStudentData] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYearId, setSelectedYearId] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [users, students, teachers, classrooms, subjects, years] = await Promise.all([
          adminService.getAllUsers(),
          adminService.getAllStudents(),
          adminService.getAllTeachers(),
          adminService.getAllClassrooms(),
          adminService.getAllSubjects(),
          adminService.getAllAcademicYears(),
        ]);
        setCounts({
          users: users.length, students: students.length, teachers: teachers.length,
          classrooms: classrooms.length, subjects: subjects.length,
        });
        setAcademicYears(years);

        // Bar chart: student count per class (tất cả)
        setClassStudentData(classrooms.map(c => ({
          name: c.classroomName + (c.academicYearName ? ` (${c.academicYearName})` : ''),
          'Số HS': c.studentCount || 0,
          'Sức chứa': c.maxStudents || 0,
        })));

      } catch { setError('Không thể tải dữ liệu thống kê'); }
      finally { setLoading(false); }
    })();
  }, []);

  // Filter biểu đồ theo năm học
  const handleYearFilter = async (yearId) => {
    setSelectedYearId(yearId);
    try {
      const classrooms = yearId
        ? await adminService.getClassroomsByYear(yearId)
        : await adminService.getAllClassrooms();
      setClassStudentData(classrooms.map(c => ({
        name: c.classroomName + (c.academicYearName ? ` (${c.academicYearName})` : ''),
        'Số HS': c.studentCount || 0,
        'Sức chứa': c.maxStudents || 0,
      })));
    } catch { /* ignore */ }
  };

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress sx={{ color: t.primary }} size={36} thickness={4} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải thống kê...</Typography>
    </Box>
  );

  const statCards = [
    { label: 'Tài khoản', value: counts.users },
    { label: 'Học sinh', value: counts.students },
    { label: 'Giáo viên', value: counts.teachers },
    { label: 'Lớp học', value: counts.classrooms },
    { label: 'Môn học', value: counts.subjects },
  ];

  const axisTick = { fill: t.muted, fontSize: 11 };
  const tooltipStyle = {
    background: t.paper, border: `1px solid ${t.border}`, borderRadius: 4,
    boxShadow: 'none', fontSize: 12, color: t.ink,
  };
  const selectedYear = academicYears.find(y => y.id === selectedYearId);

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Quản trị · Thống kê"
        title="Thống kê tổng quan"
        subtitle="Tổng hợp số liệu tài khoản, học sinh, giáo viên, lớp học và môn học trong hệ thống."
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Số liệu tổng */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {statCards.map((s) => (
          <Grid key={s.label} size={{ xs: 6, sm: 4, md: 'grow' }}>
            <Stat label={s.label} value={s.value} />
          </Grid>
        ))}
      </Grid>

      {/* Bar Chart - Số HS theo lớp */}
<<<<<<< HEAD
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ScheduleRounded sx={{ color: '#6C63FF' }} />
              <Typography variant="h6" sx={{ color: 'text.primary', fontWeight: 600 }}>Số học sinh theo lớp</Typography>
            </Box>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Năm học</InputLabel>
              <Select value={selectedYearId} onChange={(e) => handleYearFilter(e.target.value)} label="Năm học">
                <MenuItem value="">Tất cả</MenuItem>
                {academicYears.map((y) => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          {classStudentData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={classStudentData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} />
                <XAxis dataKey="name" tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} />
                <YAxis tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: isDark ? '#1E293B' : '#fff', border: 'none', borderRadius: 8 }} />
                <Bar dataKey="Số HS" fill="#6C63FF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Sức chứa" fill={isDark ? '#475569' : '#CBD5E1'} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>Chưa có dữ liệu lớp học</Typography>
          )}
        </CardContent>
      </Card>
=======
      <Section
        title="Số học sinh theo lớp"
        subtitle={`Sĩ số hiện tại so với sức chứa · ${selectedYear ? `Năm học ${selectedYear.name}` : 'Tất cả năm học'}`}
        actions={
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Năm học</InputLabel>
            <Select value={selectedYearId} onChange={(e) => handleYearFilter(e.target.value)} label="Năm học">
              <MenuItem value="">Tất cả</MenuItem>
              {academicYears.map((y) => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
            </Select>
          </FormControl>
        }
      >
        {classStudentData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={classStudentData} margin={{ top: 8, right: 16, left: -8, bottom: 4 }} barGap={2}>
              <CartesianGrid strokeDasharray="2 4" stroke={t.border} strokeWidth={1} vertical={false} />
              <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={{ stroke: t.border }} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: t.ink, fontWeight: 600 }}
                cursor={{ fill: t.subtle }} />
              <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12, color: t.muted }} />
              <Bar dataKey="Số HS" fill={t.chart[0]} radius={[2, 2, 0, 0]} maxBarSize={36} />
              <Bar dataKey="Sức chứa" fill={t.faint} fillOpacity={0.35} radius={[2, 2, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState title="Chưa có dữ liệu lớp học" />
        )}
      </Section>
>>>>>>> code/unittest
    </Box>
  );
}
