import { useState, useEffect } from 'react';
import { teacherService } from '../../services/teacherService';
import {
<<<<<<< HEAD
  Box, Typography, Card, CardContent, Grid, Avatar, CircularProgress, Alert,
  useTheme, Divider, Chip, TextField, MenuItem,
=======
  Box, Typography, Grid, CircularProgress, Alert, TextField, MenuItem,
>>>>>>> code/unittest
} from '@mui/material';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { useTokens } from '../../theme/tokens';
import { PageHeader, Section, Stat, EmptyState } from '../../components/ui';
import PageIcon from '@mui/icons-material/InsightsOutlined';

/** Tiêu đề phần (cấp dưới PageHeader): serif + kẻ dòng mảnh. */
function PartHeading({ title, subtitle }) {
  const t = useTokens();
  return (
    <Box sx={{ mb: 2, pb: 1, borderBottom: `1px solid ${t.border}` }}>
      <Typography variant="h5" component="h2" sx={{ color: t.ink, fontSize: '1.3rem' }}>{title}</Typography>
      {subtitle && <Typography variant="body2" sx={{ color: t.muted, mt: 0.25 }}>{subtitle}</Typography>}
    </Box>
  );
}

function ChartEmpty({ height, text = 'Chưa có dữ liệu' }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height }}>
      <EmptyState title={text} sx={{ py: 0 }} />
    </Box>
  );
}

function getRank(avg) {
  if (avg >= 8) return 'Giỏi';
  if (avg >= 6.5) return 'Khá';
  if (avg >= 5) return 'Trung bình';
  return 'Yếu';
}

function computeStudentAverage(grades) {
  // Given all grade entries for one student, compute overall average across subjects
  const validGrades = grades.filter(g => g.averageScore != null);
  if (validGrades.length === 0) return null;
  return validGrades.reduce((sum, g) => sum + g.averageScore, 0) / validGrades.length;
}

/** Màu xếp loại = khóa token, cùng ngưỡng với gradeColor (Giỏi xanh lục, Khá navy, TB vàng đất, Yếu đỏ mực). */
const RANK_TONES = { 'Giỏi': 'success', 'Khá': 'primary', 'Trung bình': 'warning', 'Yếu': 'accent' };
const RANK_COLORS = RANK_TONES; // trường `color` trong dữ liệu biểu đồ tròn giữ khóa token
const gradeTone = (avg) => RANK_TONES[getRank(avg)];

export default function TeacherStatistics() {
  const t = useTokens();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  // Homeroom stats
  const [homeroomRankData, setHomeroomRankData] = useState([]);
  const [homeroomSubjectAvg, setHomeroomSubjectAvg] = useState([]);
  const [homeroomRankCount, setHomeroomRankCount] = useState({ 'Giỏi': 0, 'Khá': 0, 'Trung bình': 0, 'Yếu': 0, 'Chưa xét': 0 });
  const [homeroomTotal, setHomeroomTotal] = useState(0);
  const [hasHomeroom, setHasHomeroom] = useState(true);
  const [homeroomClassData, setHomeroomClassData] = useState(null);

  // Teaching stats
  const [teachingClassAvg, setTeachingClassAvg] = useState([]);
  const [teachingRankByClass, setTeachingRankByClass] = useState([]);
  const [teachingTotal, setTeachingTotal] = useState(0);
  const [teachingPassRate, setTeachingPassRate] = useState(null);
  const [teachingOverallAvg, setTeachingOverallAvg] = useState(null);
  const [teachingBestClass, setTeachingBestClass] = useState('—');

  const loadStats = async (semId) => {
    try {
      // === HOMEROOM SECTION ===
      try {
        const [profile, classrooms] = await Promise.all([
          teacherService.getProfile(),
          teacherService.getMyClassrooms(),
        ]);
        const teacherName = profile.fullName || profile.username;
        const homeroomClass = classrooms.find(c => c.homeroomTeacher === teacherName);

        if (!homeroomClass) {
          setHasHomeroom(false);
        } else {
          setHomeroomClassData(homeroomClass);
          const [students, grades] = await Promise.all([
            teacherService.getStudentsByClass(homeroomClass.classId),
            teacherService.getHomeroomGrades(semId || undefined),
          ]);

          setHomeroomTotal(students.length);

          const studentGrades = {};
          const subjectMap = {};

          grades.forEach(g => {
            if (!studentGrades[g.studentId]) studentGrades[g.studentId] = [];
            studentGrades[g.studentId].push(g);

            if (g.averageScore != null) {
              const subject = g.subjectName || 'Không rõ';
              if (!subjectMap[subject]) subjectMap[subject] = { total: 0, count: 0 };
              subjectMap[subject].total += g.averageScore;
              subjectMap[subject].count++;
            }
          });

          const rankCount = { 'Giỏi': 0, 'Khá': 0, 'Trung bình': 0, 'Yếu': 0 };
          let ranked = 0;
          Object.values(studentGrades).forEach(sGrades => {
            const avg = computeStudentAverage(sGrades);
            if (avg != null) { rankCount[getRank(avg)]++; ranked++; }
          });
          const chuaXet = students.length - ranked;
          setHomeroomRankCount({ ...rankCount, 'Chưa xét': chuaXet });

          setHomeroomRankData(
            Object.entries(rankCount)
              .filter(([, v]) => v > 0)
              .map(([name, value]) => ({ name, value, color: RANK_COLORS[name] }))
          );

          setHomeroomSubjectAvg(
            Object.entries(subjectMap).map(([name, { total, count }]) => ({
              name,
              'Điểm trung bình': Math.round((total / count) * 100) / 100,
            }))
          );
        }
      } catch {
        setHasHomeroom(false);
      }

      // === TEACHING SECTION ===
      try {
        const classrooms = await teacherService.getMyClassrooms();
        const classAvgs = [];
        const rankByClass = [];
        let allScores = [];
        let passCount = 0;
        let totalGraded = 0;

        for (const cls of classrooms) {
          try {
            const grades = await teacherService.getGradesByClass(cls.classId, semId || undefined);
            const validGrades = grades.filter(g => g.averageScore != null);
            totalGraded += validGrades.length;
            passCount += validGrades.filter(g => g.averageScore >= 5).length;

            let avg = 0;
            if (validGrades.length > 0) {
              avg = validGrades.reduce((sum, g) => sum + g.averageScore, 0) / validGrades.length;
              allScores.push(...validGrades.map(g => g.averageScore));
            }
            classAvgs.push({
              name: cls.classroomName,
              'Điểm trung bình': Math.round(avg * 100) / 100,
              'Số HS': validGrades.length,
            });

            const rc = { 'Giỏi': 0, 'Khá': 0, 'Trung bình': 0, 'Yếu': 0 };
            validGrades.forEach(g => {
              const r = getRank(g.averageScore);
              if (r === 'Trung bình') rc['Trung bình']++;
              else rc[r]++;
            });
            rankByClass.push({ name: cls.classroomName, ...rc });
<<<<<<< HEAD
          } catch { }
=======
          } catch { /* bỏ qua lớp lỗi */ }
>>>>>>> code/unittest
        }

        setTeachingTotal(classrooms.length);
        setTeachingClassAvg(classAvgs);
        setTeachingRankByClass(rankByClass);
        if (totalGraded > 0) setTeachingPassRate(Math.round((passCount / totalGraded) * 100));

        if (allScores.length > 0) {
          const overall = allScores.reduce((a, b) => a + b, 0) / allScores.length;
          setTeachingOverallAvg(Math.round(overall * 100) / 100);
        }

        if (classAvgs.length > 0) {
          const best = classAvgs.reduce((a, b) => (a['Điểm trung bình'] >= b['Điểm trung bình'] ? a : b));
          if (best['Điểm trung bình'] > 0) setTeachingBestClass(`${best.name} (${best['Điểm trung bình']})`);
        }
<<<<<<< HEAD
      } catch { }
=======
      } catch { /* ignore */ }
>>>>>>> code/unittest

    } catch { setError('Không thể tải dữ liệu thống kê'); }
  };

  useEffect(() => {
    (async () => {
      try {
        const sems = await teacherService.getSemesters();
        setSemesters(sems);
        const current = sems.find(s => s.isCurrent);
        const semId = current?.id || '';
        if (current) setSelectedSemester(current.id);
        await loadStats(semId);
      } catch { setError('Không thể tải dữ liệu thống kê'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    setLoading(true);
    await loadStats(semId);
    setLoading(false);
  };

<<<<<<< HEAD
=======

  const axisTick = { fill: t.muted, fontSize: 11 };
  const tooltipStyle = {
    background: t.paper, border: `1px solid ${t.border}`, borderRadius: 4,
    boxShadow: 'none', fontSize: 12, color: t.ink,
  };
  const legendStyle = { fontSize: 12, color: t.muted };
  const gridProps = { strokeDasharray: '2 4', stroke: t.border, strokeWidth: 1, vertical: false };

>>>>>>> code/unittest
  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress sx={{ color: t.primary }} size={36} thickness={4} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải thống kê...</Typography>
    </Box>
  );

  const currentSem = semesters.find(s => s.id === selectedSemester);
  const semLabel = currentSem ? `${currentSem.name}, ${currentSem.academicYearName}` : null;

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline={`Giáo viên · Thống kê${semLabel ? ` · ${semLabel}` : ''}`}
        title="Thống kê kết quả học tập"
        subtitle="Xếp loại học lực và điểm trung bình của lớp chủ nhiệm và các lớp giảng dạy."
        actions={semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 220 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

      {/* ==================== HOMEROOM SECTION ==================== */}
<<<<<<< HEAD
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #FF6584, #EC4899)', boxShadow: '0 4px 20px rgba(255,101,132,0.3)' }}>
          <HomeRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Thống kê lớp chủ nhiệm</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Kết quả học tập và xếp loại</Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        {semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 200 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' ⭐' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Box>
=======
      <PartHeading
        title={homeroomClassData?.classroomName ? `Lớp chủ nhiệm ${homeroomClassData.classroomName}` : 'Lớp chủ nhiệm'}
        subtitle="Kết quả học tập và xếp loại học lực"
      />
>>>>>>> code/unittest

      {hasHomeroom ? (
        <>
          {/* Xếp loại — số liệu */}
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            {[
              { label: 'Sĩ số', value: homeroomTotal, tone: 'ink' },
              { label: 'Giỏi', value: homeroomRankCount['Giỏi'], tone: RANK_TONES['Giỏi'] },
              { label: 'Khá', value: homeroomRankCount['Khá'], tone: RANK_TONES['Khá'] },
              { label: 'Trung bình', value: homeroomRankCount['Trung bình'], tone: RANK_TONES['Trung bình'] },
              { label: 'Yếu', value: homeroomRankCount['Yếu'], tone: RANK_TONES['Yếu'] },
              { label: 'Chưa xét', value: homeroomRankCount['Chưa xét'], tone: 'muted' },
            ].map((r) => (
              <Grid key={r.label} size={{ xs: 4, sm: 4, md: 2 }}>
                <Stat label={r.label} value={r.value} tone={r.tone} />
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={2.5} sx={{ mb: 4 }}>
            {/* Pie Chart */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Section title="Phân bố xếp loại học lực" subtitle="Theo điểm trung bình các môn" sx={{ height: '100%' }}>
                {homeroomRankData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={homeroomRankData} cx="50%" cy="50%" innerRadius={62} outerRadius={96} paddingAngle={1}
                        dataKey="value" stroke={t.paper} strokeWidth={2} isAnimationActive={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={{ stroke: t.border }}>
                        {homeroomRankData.map((entry, idx) => <Cell key={idx} fill={t[entry.color] || t.chart[idx % t.chart.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: t.ink }} />
                      <Legend iconType="square" iconSize={10} wrapperStyle={legendStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty height={280} text="Chưa có dữ liệu điểm" />
                )}
              </Section>
            </Grid>

            {/* Bar Chart - by subject */}
            <Grid size={{ xs: 12, md: 7 }}>
              <Section title="Điểm trung bình theo môn" subtitle="Thang điểm 10 · vạch đỏ là ngưỡng đạt 5,0" sx={{ height: '100%' }}>
                {homeroomSubjectAvg.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={homeroomSubjectAvg} margin={{ top: 8, right: 16, left: -16, bottom: 50 }}>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={{ stroke: t.border }}
                        angle={-35} textAnchor="end" interval={0} height={60} />
                      <YAxis domain={[0, 10]} tick={axisTick} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: t.ink, fontWeight: 600 }}
                        cursor={{ fill: t.subtle }}
                        formatter={(value) => [value.toFixed(2), 'Điểm trung bình']} />
                      <ReferenceLine y={5} stroke={t.accent} strokeDasharray="4 3" strokeWidth={1} />
                      <Bar dataKey="Điểm trung bình" fill={t.chart[0]} radius={[2, 2, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartEmpty height={280} />
                )}
              </Section>
            </Grid>
          </Grid>
        </>
      ) : (
        <Alert severity="info" sx={{ mb: 4 }}>Bạn chưa được phân công lớp chủ nhiệm.</Alert>
      )}

      {/* ==================== TEACHING SECTION (CHI TIẾT) ==================== */}
      <PartHeading
        title="Các lớp giảng dạy"
        subtitle={`${teachingTotal} lớp · Kết quả giảng dạy bộ môn`}
      />

      {/* Số liệu tổng quan lớp dạy */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Số lớp dạy" value={teachingTotal} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Tỉ lệ đạt (≥ 5,0)" value={teachingPassRate != null ? `${teachingPassRate}%` : '—'} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Điểm trung bình chung"
            value={teachingOverallAvg != null ? teachingOverallAvg.toFixed(2) : '—'}
            tone={teachingOverallAvg != null ? gradeTone(teachingOverallAvg) : 'ink'}
            note={teachingOverallAvg != null ? `Xếp loại: ${getRank(teachingOverallAvg)}` : undefined}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat
            label="Lớp cao nhất"
            value={<Box component="span" sx={{ fontSize: '1.25rem', lineHeight: 1.6, display: 'block' }}>{teachingBestClass}</Box>}
            tone="primary"
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        {/* Biểu đồ xếp loại theo lớp (Stacked Bar) */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Xếp loại học sinh theo lớp" subtitle="Số học sinh theo từng mức học lực" sx={{ height: '100%' }}>
            {teachingRankByClass.length > 0 ? (
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={teachingRankByClass} margin={{ top: 8, right: 16, left: -16, bottom: 50 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={{ stroke: t.border }}
                    angle={-35} textAnchor="end" interval={0} height={60} />
                  <YAxis tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: t.ink, fontWeight: 600 }} cursor={{ fill: t.subtle }} />
                  <Legend iconType="square" iconSize={10} wrapperStyle={legendStyle} />
                  <Bar dataKey="Giỏi" stackId="rank" fill={t[RANK_TONES['Giỏi']]} maxBarSize={44} />
                  <Bar dataKey="Khá" stackId="rank" fill={t[RANK_TONES['Khá']]} maxBarSize={44} />
                  <Bar dataKey="Trung bình" stackId="rank" fill={t[RANK_TONES['Trung bình']]} maxBarSize={44} />
                  <Bar dataKey="Yếu" stackId="rank" fill={t[RANK_TONES['Yếu']]} radius={[2, 2, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty height={340} />
            )}
          </Section>
        </Grid>

        {/* Biểu đồ Điểm trung bình theo lớp */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Điểm trung bình theo lớp" subtitle="Thang điểm 10 · vạch đỏ là ngưỡng đạt 5,0" sx={{ height: '100%' }}>
            {teachingClassAvg.length > 0 ? (
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={teachingClassAvg} margin={{ top: 8, right: 16, left: -16, bottom: 50 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={{ stroke: t.border }}
                    angle={-35} textAnchor="end" interval={0} height={60} />
                  <YAxis domain={[0, 10]} tick={axisTick} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: t.ink, fontWeight: 600 }} cursor={{ fill: t.subtle }}
                    formatter={(value, name) => [name === 'Điểm trung bình' ? value.toFixed(2) : value, name]} />
                  <Legend iconType="square" iconSize={10} wrapperStyle={legendStyle} />
                  <ReferenceLine y={5} stroke={t.accent} strokeDasharray="4 3" strokeWidth={1} />
                  <Bar dataKey="Điểm trung bình" fill={t.chart[0]} radius={[2, 2, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty height={340} />
            )}
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
