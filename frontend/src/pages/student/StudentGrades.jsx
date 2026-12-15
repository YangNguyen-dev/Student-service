import { useState, useEffect } from 'react';
import { studentService } from '../../services/studentService';
import {
<<<<<<< HEAD
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Avatar, Chip, Grid,
  useTheme, LinearProgress, Tooltip, TextField, MenuItem,
=======
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Tooltip, TextField, MenuItem,
>>>>>>> code/unittest
} from '@mui/material';
import { useTokens, gradeColor, FONT_SANS } from '../../theme/tokens';
import { classifyGrade, CLASSIFICATIONS } from '../../constants';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/WorkspacePremiumOutlined';

/** Tông màu Tag theo xếp loại học lực. */
const CLASSIFICATION_TONE = {
  [CLASSIFICATIONS.EXCELLENT.label]: 'success',
  [CLASSIFICATIONS.GOOD.label]: 'primary',
  [CLASSIFICATIONS.AVERAGE.label]: 'warning',
  [CLASSIFICATIONS.WEAK.label]: 'accent',
};

const SCORE_COLUMNS = [
  { key: 'oralScore', label: 'TX 1', title: 'Thường xuyên 1' },
  { key: 'quiz15Score', label: 'TX 2', title: 'Thường xuyên 2' },
  { key: 'midtermScore', label: 'Giữa kỳ', title: 'Giữa kỳ' },
  { key: 'finalScore', label: 'Cuối kỳ', title: 'Cuối kỳ' },
];

export default function StudentGrades() {
  const t = useTokens();
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');
<<<<<<< HEAD
=======
  const [conduct, setConduct] = useState(null);
>>>>>>> code/unittest

  useEffect(() => {
    (async () => {
      try {
<<<<<<< HEAD
        const [g, sems] = await Promise.all([
          studentService.getGrades(),
          studentService.getSemesters(),
=======
        const [g, sems, conductRows] = await Promise.all([
          studentService.getGrades(),
          studentService.getSemesters(),
          studentService.getMyConduct(),
>>>>>>> code/unittest
        ]);
        setGrades(g);
        setSemesters(sems);
        // Pre-select current semester
        const current = sems.find(s => s.isCurrent);
<<<<<<< HEAD
        if (current) setSelectedSemester(current.id);
=======
        const semesterId = current?.id || '';
        setSelectedSemester(semesterId);
        setConduct(conductRows.find((c) => !semesterId || String(c.semesterId) === String(semesterId)) || null);
>>>>>>> code/unittest
      }
      catch { setError('Không thể tải bảng điểm'); }
      finally { setLoading(false); }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
    try {
<<<<<<< HEAD
      setGrades(await studentService.getGrades(semId || undefined));
    } catch { setError('Không thể tải bảng điểm'); }
  };

  const getGradeColor = (score) => {
    if (score >= 8) return '#10B981';
    if (score >= 6.5) return '#6C63FF';
    if (score >= 5) return '#F59E0B';
    return '#EF4444';
  };

  const getGradeLabel = (score) => {
    if (score >= 8) return 'Giỏi';
    if (score >= 6.5) return 'Khá';
    if (score >= 5) return 'Trung Bình';
    return 'Yếu';
  };

  const getGradeEmoji = (score) => {
    if (score >= 9) return '🏆';
    if (score >= 8) return '⭐';
    if (score >= 6.5) return '👍';
    if (score >= 5) return '📝';
    return '📚';
=======
      const [nextGrades, conductRows] = await Promise.all([
        studentService.getGrades(semId || undefined),
        studentService.getMyConduct(semId || undefined),
      ]);
      setGrades(nextGrades);
      setConduct(conductRows[0] || null);
    } catch { setError('Không thể tải bảng điểm'); }
>>>>>>> code/unittest
  };

  // Stats
  const totalAvg = grades.length > 0
    ? (grades.reduce((sum, g) => sum + (g.averageScore || 0), 0) / grades.length)
    : 0;
  const excellentCount = grades.filter(g => g.averageScore >= 8).length;
  const goodCount = grades.filter(g => g.averageScore >= 6.5 && g.averageScore < 8).length;
  const highestGrade = grades.length > 0
    ? grades.reduce((max, g) => (g.averageScore || 0) > (max.averageScore || 0) ? g : max, grades[0])
    : null;

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải bảng điểm...</Typography>
    </Box>
  );

  const currentSem = semesters.find(s => String(s.id) === String(selectedSemester));
  const semLabel = currentSem ? `${currentSem.name} — Năm học ${currentSem.academicYearName}` : 'Tất cả học kỳ';
  const totalClass = classifyGrade(totalAvg);

  // Kẻ cột dọc mảnh như sổ điểm giấy
  const ruled = { borderRight: `1px solid ${t.border}`, '&:last-of-type': { borderRight: 0 } };

  return (
<<<<<<< HEAD
    <Box sx={{
      animation: 'fadeIn 0.5s ease-out',
      '@keyframes fadeIn': { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'none' } },
      '@keyframes slideUp': { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'none' } },
      '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.5 } },
      '@keyframes shimmer': { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
    }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Avatar sx={{
          width: 52, height: 52,
          background: 'linear-gradient(135deg, #6C63FF, #FF6584)',
          boxShadow: '0 4px 20px rgba(108,99,255,0.3)',
          animation: 'slideUp 0.4s ease-out',
        }}>
          <GradeRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Bảng điểm
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Kết quả học tập • {grades.length} môn học
          </Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        {semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 200 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' ⭐' : ''}
=======
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Học sinh · Kết quả học tập"
        title="Bảng điểm"
        subtitle={`${semLabel} · ${grades.length} môn học`}
        actions={semesters.length > 0 && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)}
            sx={{ minWidth: 220 }}>
            {semesters.map(s => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
>>>>>>> code/unittest
              </MenuItem>
            ))}
          </TextField>
        )}
<<<<<<< HEAD
      </Box>
=======
      />
>>>>>>> code/unittest

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Phiếu điểm */}
      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 1.75, borderBottom: `2px solid ${t.rule}`, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.05rem' }}>
            Phiếu điểm chi tiết theo môn
          </Typography>
          <Typography variant="caption" sx={{ color: t.muted }}>
            Thang điểm 10 · TX: thường xuyên
          </Typography>
        </Box>
        <TableContainer>
          <Table sx={{ '& td, & th': ruled }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 48 }} align="center">STT</TableCell>
                <TableCell>Môn học</TableCell>
                {SCORE_COLUMNS.map(c => (
                  <TableCell key={c.key} align="center" title={c.title}>{c.label}</TableCell>
                ))}
                <TableCell align="center">TB môn</TableCell>
                <TableCell align="center">Xếp loại</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {grades.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} sx={{ p: 0 }}>
                    <EmptyState title="Chưa có điểm nào" hint="Điểm sẽ hiển thị khi giáo viên nhập điểm cho học kỳ này." />
                  </TableCell>
                </TableRow>
              ) : grades.map((g, i) => {
                const avg = g.averageScore;
                return (
                  <TableRow key={i} hover>
                    <TableCell align="center" className="tabular" sx={{ color: t.faint }}>{i + 1}</TableCell>
                    <TableCell sx={{ color: t.ink, fontWeight: 600 }}>{g.subjectName}</TableCell>
                    {SCORE_COLUMNS.map(c => {
                      const score = g[c.key];
                      return (
                        <TableCell key={c.key} align="center" className="tabular"
                          sx={{ color: gradeColor(score, t), fontWeight: score != null ? 600 : 400 }}>
                          {score ?? '—'}
                        </TableCell>
                      );
                    })}
                    <TableCell align="center" className="tabular" sx={{ backgroundColor: t.subtle }}>
                      {avg != null ? (
                        <Tooltip title={`${avg.toFixed(2)} điểm`} arrow>
                          <Box component="span" sx={{ color: gradeColor(avg, t), fontWeight: 700, fontFamily: FONT_SANS, fontSize: '0.95rem' }}>
                            {avg.toFixed(1)}
                          </Box>
                        </Tooltip>
                      ) : <Box component="span" sx={{ color: t.faint }}>—</Box>}
                    </TableCell>
                    <TableCell align="center">
                      {avg != null && (
                        <Tag tone={CLASSIFICATION_TONE[classifyGrade(avg)]}>{classifyGrade(avg)}</Tag>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Dòng tổng kết học kỳ */}
        {(grades.length > 0 || conduct) && (
          <Box sx={{
            px: 2.5, py: 2, borderTop: `2px solid ${t.rule}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3, flexWrap: 'wrap',
          }}>
            {grades.length > 0 && (
              <Box>
                <Typography variant="overline" component="div" sx={{ color: t.muted }}>
                  Tổng kết học kỳ
                </Typography>
                <Typography variant="body2" className="tabular" sx={{ color: t.muted }}>
                  Môn đạt Giỏi: <Box component="strong" sx={{ color: t.ink }}>{excellentCount}/{grades.length}</Box>
                  {' · '}Khá: <Box component="strong" sx={{ color: t.ink }}>{goodCount}/{grades.length}</Box>
                  {highestGrade?.averageScore != null && (
                    <>
                      {' · '}Cao nhất: <Box component="strong" sx={{ color: t.ink }}>
                        {highestGrade.subjectName} ({highestGrade.averageScore.toFixed(1)})
                      </Box>
                    </>
                  )}
                </Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', alignItems: 'stretch', gap: 3, flexWrap: 'wrap' }}>
              {grades.length > 0 && (
                <>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="caption" sx={{ color: t.muted, display: 'block' }}>Điểm trung bình học kỳ</Typography>
                    <Typography className="tabular" sx={{
                      fontFamily: FONT_SANS, fontWeight: 700, fontSize: '2rem', lineHeight: 1.15,
                      color: gradeColor(totalAvg, t),
                    }}>
                      {totalAvg.toFixed(2)}
                    </Typography>
                  </Box>
                  <Box sx={{ borderLeft: `1px solid ${t.border}`, pl: 3, textAlign: 'right' }}>
                    <Typography variant="caption" sx={{ color: t.muted, display: 'block' }}>Xếp loại học lực</Typography>
                    <Typography sx={{
                      fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.6rem', lineHeight: 1.3,
                      color: t[CLASSIFICATION_TONE[totalClass]] || t.ink,
                    }}>
                      {totalClass}
                    </Typography>
                  </Box>
                </>
              )}
              <Box sx={{ borderLeft: `1px solid ${t.border}`, pl: 3, textAlign: 'right' }}>
                <Typography variant="caption" sx={{ color: t.muted, display: 'block' }}>Hạnh kiểm</Typography>
                <Typography sx={{
                  fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.2rem', lineHeight: 1.7,
                  color: conduct ? t.primary : t.faint,
                }}>
                  {conduct ? ({ TOT: 'Tốt', KHA: 'Khá', TB: 'Trung bình', YEU: 'Yếu' }[conduct.rating] || conduct.rating) : 'Chưa xếp loại'}
                </Typography>
                {conduct?.note && (
                  <Typography variant="caption" sx={{ color: t.muted, display: 'block', maxWidth: 280 }}>
                    {conduct.note}
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>
        )}
      </Card>
    </Box>
  );
}
