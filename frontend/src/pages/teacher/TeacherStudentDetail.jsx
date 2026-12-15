import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, CircularProgress, Alert, Avatar, Button, Grid,
  Table, TableHead, TableRow, TableCell, TableBody, TableContainer, MenuItem, TextField, Tabs, Tab,
} from '@mui/material';
import {
  ArrowBackRounded, PersonRounded, StarRounded, EmojiEventsRounded, TrendingUpRounded, ReportProblemRounded,
  MenuBookRounded, SpaceDashboardOutlined, ViewListOutlined,
} from '@mui/icons-material';
import { useTokens, gradeColor } from '../../theme/tokens';
import { PageHeader, Section, Stat, BarList } from '../../components/ui';
import { fmt1, mean, rankOf } from './classInsights';
import { genderLabel } from '../../constants';
import PageIcon from '@mui/icons-material/PersonSearchOutlined';

/** Một dòng trong "phiếu hồ sơ": nhãn nhỏ muted, giá trị màu mực, kẻ dòng phía dưới. */
function InfoRow({ label, children, t }) {
  return (
    <Box sx={{
      display: 'grid', gridTemplateColumns: '130px 1fr', gap: 2,
      alignItems: 'baseline', py: 1.25, borderBottom: `1px solid ${t.border}`,
    }}>
      <Typography variant="body2" sx={{ color: t.muted, fontSize: '0.8rem' }}>{label}</Typography>
      <Typography variant="body2" sx={{ color: t.ink, fontSize: '0.9rem', minWidth: 0, overflowWrap: 'anywhere' }}>{children}</Typography>
    </Box>
  );
}

/** Giáo viên xem hồ sơ + điểm của 1 học sinh trong lớp đang dạy/chủ nhiệm. */
export default function TeacherStudentDetail() {
  const t = useTokens();
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'detail' ? 'detail' : 'overview';
  const [profile, setProfile] = useState(null);
  const [grades, setGrades] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [semesterId, setSemesterId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [p, s] = await Promise.all([
          teacherService.getStudentProfile(studentId),
          teacherService.getSemesters(),
        ]);
        setProfile(p);
        setSemesters(s);
        const current = s.find((x) => x.isCurrent);
        setSemesterId(current?.id || s[0]?.id || '');
      } catch (e) {
        setError(e.response?.data?.message || 'Không thể tải hồ sơ học sinh');
      } finally {
        setLoading(false);
      }
    })();
  }, [studentId]);

  useEffect(() => {
    if (!semesterId) return;
    (async () => {
      try {
        const g = await teacherService.getStudentGrades(studentId, semesterId);
        setGrades(g);
      } catch { /* ignore */ }
    })();
  }, [studentId, semesterId]);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={32} /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!profile) return null;

  const currentSem = semesters.find((s) => s.id === semesterId);

  const ruledTable = {
    '& .MuiTableCell-root': { borderRight: `1px solid ${t.border}` },
    '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
  };

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Giáo viên · Hồ sơ học sinh"
        title={profile.fullName || profile.username}
        subtitle={[
          profile.classroomName && `Lớp ${profile.classroomName}`,
          profile.academicYearName,
          currentSem && `${currentSem.name} — ${currentSem.academicYearName}`,
        ].filter(Boolean).join(' · ') || undefined}
        actions={<>
          <Button variant="outlined" startIcon={<ArrowBackRounded />} onClick={() => navigate(-1)} sx={{ color: t.muted }}>
            Quay lại
          </Button>
          <Button variant="contained" onClick={() => navigate(`/teacher/students/${studentId}/profile`)}>
            Hồ sơ học sinh
          </Button>
        </>}
      />

      <Tabs value={view} sx={{ mb: 2.25 }} onChange={(_, v) => {
        const next = new URLSearchParams(params);
        next.set('view', v);
        setParams(next, { replace: true });
      }}>
        <Tab value="overview" icon={<SpaceDashboardOutlined fontSize="small" />} iconPosition="start" label="Tổng quan" />
        <Tab value="detail" icon={<ViewListOutlined fontSize="small" />} iconPosition="start" label="Chi tiết" />
      </Tabs>

      {view === 'overview' && <StudentOverview grades={grades} semesterLabel={currentSem ? `${currentSem.name} — ${currentSem.academicYearName}` : ''} />}

      {view === 'detail' && <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Section title="Phiếu hồ sơ">
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pb: 2, borderBottom: `1px solid ${t.border}` }}>
              <Avatar src={profile.avatarUrl ? `/api${profile.avatarUrl}` : undefined}
                sx={{ width: 64, height: 64, backgroundColor: t.primarySoft, color: t.primary, border: `1px solid ${t.border}` }}>
                {!profile.avatarUrl && <PersonRounded sx={{ fontSize: 32 }} />}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" sx={{ color: t.ink, lineHeight: 1.25 }}>{profile.fullName || profile.username}</Typography>
                <Typography variant="body2" className="tabular" sx={{ color: t.muted }}>{profile.studentCode}</Typography>
              </Box>
            </Box>
            <InfoRow label="Mã học sinh" t={t}><span className="tabular">{profile.studentCode || '—'}</span></InfoRow>
            <InfoRow label="Lớp" t={t}>{profile.classroomName || '—'}</InfoRow>
            <InfoRow label="Năm học" t={t}>{profile.academicYearName || '—'}</InfoRow>
            <InfoRow label="Ngày sinh" t={t}><span className="tabular">{profile.dateOfBirth || '—'}</span></InfoRow>
            <InfoRow label="Giới tính" t={t}>{genderLabel(profile.gender)}</InfoRow>
            <InfoRow label="Email" t={t}>{profile.email || '—'}</InfoRow>
          </Section>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Section
            title="Điểm theo học kỳ"
            noPadding
            actions={
              <TextField select size="small" label="Học kỳ" value={semesterId}
                onChange={(e) => setSemesterId(e.target.value)} sx={{ minWidth: 240 }}>
                {semesters.map((s) => (
                  <MenuItem key={s.id} value={s.id}>
                    {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
                  </MenuItem>
                ))}
              </TextField>
            }
          >
            <TableContainer>
              <Table size="small" sx={ruledTable}>
                <TableHead>
                  <TableRow>
                    <TableCell>Môn</TableCell>
                    <TableCell align="center">Miệng</TableCell>
                    <TableCell align="center">15'</TableCell>
                    <TableCell align="center">Giữa kỳ</TableCell>
                    <TableCell align="center">Cuối kỳ</TableCell>
                    <TableCell align="center">TB</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {grades.length === 0 ? (
                    <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: t.muted }}>Chưa có điểm</TableCell></TableRow>
                  ) : grades.map((g) => (
                    <TableRow key={`${g.subjectName}-${g.semesterId}`}>
                      <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{g.subjectName}</TableCell>
                      <TableCell align="center" className="tabular">{g.oralScore ?? '-'}</TableCell>
                      <TableCell align="center" className="tabular">{g.quiz15Score ?? '-'}</TableCell>
                      <TableCell align="center" className="tabular">{g.midtermScore ?? '-'}</TableCell>
                      <TableCell align="center" className="tabular">{g.finalScore ?? '-'}</TableCell>
                      <TableCell align="center" className="tabular" sx={{ fontWeight: 700, color: gradeColor(g.averageScore, t) }}>
                        {g.averageScore ?? '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Section>
        </Grid>
      </Grid>}
    </Box>
  );
}

/** Tổng quan học tập của một học sinh trong học kỳ đang chọn. */
function StudentOverview({ grades, semesterLabel }) {
  const t = useTokens();
  const scored = grades.filter((g) => g.averageScore != null);
  const avg = mean(scored.map((g) => g.averageScore));
  const sorted = [...scored].sort((a, b) => b.averageScore - a.averageScore);
  const best = sorted[0];
  const weak = sorted.filter((g) => g.averageScore < 5);
  const lowest = sorted[sorted.length - 1];
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
        <Stat icon={<StarRounded />} tone="warning" label="Điểm TB học kỳ" value={fmt1(avg)} note={semesterLabel || undefined} />
        <Stat icon={<EmojiEventsRounded />} tone={rankOf(avg)?.tone || 'ink'} label="Xếp loại học lực" value={rankOf(avg)?.label || '—'}
          note={`${scored.length}/${grades.length} môn đã có điểm TB`} />
        <Stat icon={<TrendingUpRounded />} tone="primary" label="Môn cao nhất" value={best ? fmt1(best.averageScore) : '—'}
          note={best?.subjectName} />
        <Stat icon={<ReportProblemRounded />} tone="error" label="Môn dưới 5,0" value={weak.length}
          note={weak.length ? weak.map((g) => g.subjectName).join(', ') : (lowest ? `Thấp nhất: ${lowest.subjectName} (${fmt1(lowest.averageScore)})` : undefined)} />
      </Box>
      <Section title="Điểm trung bình từng môn" icon={<MenuBookRounded />}>
        <BarList max={10} emptyText="Học sinh chưa có điểm trong học kỳ này"
          items={sorted.map((g) => ({ label: g.subjectName, value: g.averageScore, display: fmt1(g.averageScore), color: rankOf(g.averageScore)?.color }))} />
        <Typography variant="caption" sx={{ color: t.faint, display: 'block', mt: 1.5 }}>
          Xem từng cột điểm ở tab “Chi tiết”.
        </Typography>
      </Section>
    </Box>
  );
}
