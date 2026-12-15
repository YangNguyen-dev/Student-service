import { useState, useEffect, Fragment, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { teacherService } from '../../services/teacherService';
import { leaveService } from '../../services/featureServices';
import {
<<<<<<< HEAD
  Box, Typography, Card, CardContent, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Avatar, Chip, Grid, Collapse,
  IconButton, Tooltip, useTheme, TextField, MenuItem,
=======
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Collapse, Button,
  IconButton, TextField, MenuItem, Tabs, Tab, InputAdornment, Tooltip,
>>>>>>> code/unittest
} from '@mui/material';
import {
  KeyboardArrowDownRounded, GroupsRounded, StarRounded, EmojiEventsRounded, VerifiedRounded,
  EventNoteRounded, BarChartRounded, MenuBookRounded, WorkspacePremiumRounded, ReportProblemRounded,
  SearchRounded, ArrowForwardRounded, BadgeOutlined, PersonSearchOutlined, SpaceDashboardOutlined, ViewListOutlined,
} from '@mui/icons-material';
import { useTokens, gradeColor } from '../../theme/tokens';
import { PageHeader, Section, Stat, EmptyState, Tag, BarList } from '../../components/ui';
import { genderLabel } from '../../constants';
import PageIcon from '@mui/icons-material/GroupsOutlined';
import { CONDUCT, RANKS, conductDistribution, fmt1, mean, pct, rankDistribution, rankOf } from './classInsights';
import { StudentShortList } from './InsightWidgets';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : d;
};
const formatScore = (s) => (s != null ? Number(s).toFixed(1) : '—');

/**
 * Lớp chủ nhiệm.
 * - Tổng quan: số liệu lớp, phân bố học lực, điểm TB theo môn, hạnh kiểm, học sinh tiêu biểu / cần quan tâm.
 * - Chi tiết: danh sách đầy đủ, tìm kiếm, bảng điểm từng em, mở trang chi tiết / hồ sơ học sinh.
 */
export default function TeacherHomeroom() {
  const t = useTokens();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'detail' ? 'detail' : 'overview';
  const [homeroomClass, setHomeroomClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState([]);
  const [conducts, setConducts] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noHomeroom, setNoHomeroom] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');
<<<<<<< HEAD

  const loadGrades = async (semId) => {
    try {
      const grs = await teacherService.getHomeroomGrades(semId || undefined);
      setGrades(grs);
    } catch { /* ignore */ }
=======
  const [query, setQuery] = useState('');

  const loadSemesterData = async (semId) => {
    const [grs, cds] = await Promise.all([
      teacherService.getHomeroomGrades(semId || undefined).catch(() => []),
      teacherService.listHomeroomConduct(semId || undefined).catch(() => []),
    ]);
    setGrades(grs || []);
    setConducts(cds || []);
>>>>>>> code/unittest
  };

  useEffect(() => {
    (async () => {
      try {
        const [profile, classrooms, sems] = await Promise.all([
          teacherService.getProfile(),
          teacherService.getMyClassrooms(),
          teacherService.getSemesters(),
        ]);
        setSemesters(sems);
<<<<<<< HEAD
        const current = sems.find(s => s.isCurrent);
=======
        const current = sems.find((s) => s.isCurrent);
>>>>>>> code/unittest
        if (current) setSelectedSemester(current.id);

        const teacherName = profile.fullName || profile.username;
        const found = classrooms.find((c) => c.homeroomTeacherId != null && c.homeroomTeacherId === profile.id)
          || classrooms.find((c) => c.homeroomTeacher === teacherName);
        if (found) {
          setHomeroomClass(found);
          const [sts] = await Promise.all([
            teacherService.getStudentsByClass(found.classId),
<<<<<<< HEAD
            teacherService.getHomeroomGrades(current?.id || undefined),
=======
            loadSemesterData(current?.id),
>>>>>>> code/unittest
          ]);
          setStudents(sts);
          leaveService.reviewQueue('PENDING').then((l) => setPendingLeaves(l.length)).catch(() => setPendingLeaves(null));
        } else {
          setNoHomeroom(true);
        }
      } catch {
        setError('Không thể tải dữ liệu');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSemesterChange = async (semId) => {
    setSelectedSemester(semId);
<<<<<<< HEAD
    await loadGrades(semId);
  };

  // Group grades by studentId
  const gradesByStudent = {};
  grades.forEach((g) => {
    if (!gradesByStudent[g.studentId]) gradesByStudent[g.studentId] = [];
    gradesByStudent[g.studentId].push(g);
  });
=======
    await loadSemesterData(semId);
  };
  const setView = (v) => {
    const next = new URLSearchParams(params);
    next.set('view', v);
    setParams(next, { replace: true });
  };
>>>>>>> code/unittest

  // ── Tổng hợp theo học sinh ──
  const rows = useMemo(() => {
    const byStudent = {};
    grades.forEach((g) => { (byStudent[g.studentId] ||= []).push(g); });
    const conductOf = Object.fromEntries(conducts.map((c) => [c.studentId, c.rating]));
    return students.map((s) => {
      const list = byStudent[s.studentId] || [];
      const avg = mean(list.map((g) => g.averageScore));
      return {
        ...s, name: s.fullName || s.username, grades: list, avg, rank: rankOf(avg),
        weakSubjects: list.filter((g) => g.averageScore != null && g.averageScore < 5).map((g) => g.subjectName),
        conduct: conductOf[s.studentId] || null,
      };
    });
  }, [students, grades, conducts]);

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải dữ liệu lớp chủ nhiệm...</Typography>
    </Box>
  );

  const currentSem = semesters.find((s) => s.id === selectedSemester);
  const subtitle = homeroomClass
    ? `Lớp ${homeroomClass.classroomName}${currentSem ? ` · ${currentSem.name} — ${currentSem.academicYearName}` : ''}`
    : 'Không có lớp chủ nhiệm';
  const openStudent = (id) => navigate(`/teacher/students/${id}`);

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Giáo viên · Lớp chủ nhiệm"
        title="Lớp chủ nhiệm"
        subtitle={subtitle}
        actions={semesters.length > 0 && !noHomeroom && (
          <TextField select label="Học kỳ" value={selectedSemester} size="small"
            onChange={(e) => handleSemesterChange(e.target.value)} sx={{ minWidth: 220 }}>
            {semesters.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name} — {s.academicYearName}{s.isCurrent ? ' (hiện tại)' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

<<<<<<< HEAD
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Avatar sx={{ width: 52, height: 52, background: 'linear-gradient(135deg, #FF6584, #FF8FA3)', boxShadow: '0 4px 20px rgba(255,101,132,0.3)' }}>
          <HomeRounded sx={{ fontSize: 28 }} />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ color: 'text.primary', fontWeight: 800, letterSpacing: '-0.02em' }}>Lớp chủ nhiệm</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {homeroomClass ? homeroomClass.classroomName : 'Không có'}
          </Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        {semesters.length > 0 && !noHomeroom && (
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
>>>>>>> code/unittest
      {noHomeroom ? (
        <Card>
          <EmptyState title="Bạn đang không chủ nhiệm lớp nào" hint="Hiện tại bạn chưa được phân công làm giáo viên chủ nhiệm." />
        </Card>
      ) : (
        <>
          {currentSem?.isGradeLocked && (
            <Alert severity="info" variant="outlined" sx={{ mb: 2, borderColor: t.border, color: t.ink, backgroundColor: t.paper }}>
              {currentSem.name} — {currentSem.academicYearName} đã khóa sổ điểm
              {currentSem.gradeLockDate ? ` (từ ngày ${formatDate(currentSem.gradeLockDate)})` : ''}.
            </Alert>
          )}

          <Tabs value={view} onChange={(_, v) => setView(v)} sx={{ mb: 2.25 }}>
            <Tab value="overview" icon={<SpaceDashboardOutlined fontSize="small" />} iconPosition="start" label="Tổng quan" />
            <Tab value="detail" icon={<ViewListOutlined fontSize="small" />} iconPosition="start" label="Chi tiết" />
          </Tabs>

          {view === 'overview'
            ? <HomeroomOverview rows={rows} homeroomClass={homeroomClass} grades={grades} pendingLeaves={pendingLeaves}
                onOpen={openStudent} onShowDetail={() => setView('detail')} navigate={navigate} />
            : <HomeroomDetail rows={rows} query={query} setQuery={setQuery} expandedId={expandedId}
                setExpandedId={setExpandedId} navigate={navigate} />}
        </>
      )}
    </Box>
  );
}

/* ═══════════════ TỔNG QUAN ═══════════════ */
function HomeroomOverview({ rows, homeroomClass, grades, pendingLeaves, onOpen, onShowDetail, navigate }) {
  const t = useTokens();
  const averages = rows.map((r) => r.avg);
  const graded = rows.filter((r) => r.avg != null);
  const classAvg = mean(averages);
  const goodCount = graded.filter((r) => r.avg >= 6.5).length;
  const males = rows.filter((r) => r.gender === 'MALE' || r.gender === 0).length;
  const females = rows.filter((r) => r.gender === 'FEMALE' || r.gender === 1).length;
  const conductTot = rows.filter((r) => r.conduct === 'TOT').length;
  const conductDone = rows.filter((r) => r.conduct).length;

  // Điểm TB theo môn của cả lớp
  const bySubject = {};
  grades.forEach((g) => { if (g.averageScore != null) (bySubject[g.subjectName] ||= []).push(g.averageScore); });
  const subjectItems = Object.entries(bySubject)
    .map(([name, list]) => ({ label: name, value: mean(list) }))
    .sort((a, b) => b.value - a.value)
    .map((s) => ({ ...s, display: fmt1(s.value), color: rankOf(s.value)?.color }));

  const top = [...graded].sort((a, b) => b.avg - a.avg).slice(0, 5).map((r) => ({
    id: r.studentId, name: r.name, code: r.studentCode, value: fmt1(r.avg), tone: r.rank?.tone, note: r.rank?.label,
  }));
  const attention = rows
    .filter((r) => (r.avg != null && r.avg < 5) || r.weakSubjects.length > 0 || r.conduct === 'TB' || r.conduct === 'YEU')
    .sort((a, b) => (a.avg ?? 10) - (b.avg ?? 10))
    .slice(0, 6)
    .map((r) => ({
      id: r.studentId, name: r.name, code: r.studentCode, value: fmt1(r.avg), tone: r.rank?.tone || 'muted',
      note: [
        r.weakSubjects.length ? `Dưới 5: ${r.weakSubjects.slice(0, 3).join(', ')}${r.weakSubjects.length > 3 ? '…' : ''}` : null,
        r.conduct === 'TB' || r.conduct === 'YEU' ? `Hạnh kiểm ${CONDUCT[r.conduct].label}` : null,
      ].filter(Boolean).join(' · '),
    }));

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))', xl: 'repeat(5, minmax(0, 1fr))' } }}>
        <Stat icon={<GroupsRounded />} tone="primary" label="Sĩ số"
          value={`${rows.length}${homeroomClass?.maxStudents ? `/${homeroomClass.maxStudents}` : ''}`}
          note={`${males} nam · ${females} nữ`} />
        <Stat icon={<StarRounded />} tone="warning" label="Điểm TB của lớp" value={fmt1(classAvg)}
          note={classAvg != null ? `Xếp loại ${rankOf(classAvg)?.label}` : 'Chưa có điểm'} />
        <Stat icon={<EmojiEventsRounded />} tone="success" label="Tỉ lệ Khá - Giỏi"
          value={graded.length ? `${pct(goodCount, graded.length)}%` : '—'} note={`${goodCount}/${graded.length} học sinh có điểm`} />
        <Stat icon={<VerifiedRounded />} tone="accent" label="Hạnh kiểm Tốt" value={`${conductTot}/${rows.length}`}
          note={conductDone < rows.length ? `${rows.length - conductDone} em chưa đánh giá` : 'Đã đánh giá đủ'} />
        <Box role="button" tabIndex={0} onClick={() => navigate('/teacher/leave?tab=review')}
          onKeyDown={(e) => { if (e.key === 'Enter') navigate('/teacher/leave?tab=review'); }}
          sx={{ cursor: 'pointer', gridColumn: { xs: '1 / -1', md: 'auto' } }}>
          <Stat icon={<EventNoteRounded />} tone="error" label="Đơn nghỉ chờ duyệt"
            value={pendingLeaves ?? '—'} note="Bấm để xử lý đơn" />
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}>
        <Section title="Phân bố học lực" icon={<BarChartRounded />} sx={{ height: '100%' }}>
          <BarList items={rankDistribution(averages)} max={Math.max(1, rows.length)} />
          <Typography variant="caption" sx={{ color: t.faint, display: 'block', mt: 1.5 }}>
            Theo điểm trung bình các môn: Giỏi ≥ {RANKS[0].min} · Khá ≥ {RANKS[1].min} · TB ≥ {RANKS[2].min}.
          </Typography>
        </Section>
        <Section title="Điểm TB theo môn" icon={<MenuBookRounded />} sx={{ height: '100%' }}>
          <BarList items={subjectItems} max={10} emptyText="Chưa có điểm môn nào" />
        </Section>
        <Section title="Hạnh kiểm" icon={<VerifiedRounded />} iconColor="#8B4FD8" sx={{ height: '100%' }}
          actions={<Button size="small" endIcon={<ArrowForwardRounded />} onClick={() => navigate('/teacher/conduct')}>Đánh giá</Button>}>
          <BarList items={conductDistribution(rows.map((r) => r.conduct))} max={Math.max(1, rows.length)} />
        </Section>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <StudentShortList title="Học sinh tiêu biểu" icon={<WorkspacePremiumRounded />} iconColor="#F5A524"
          items={top} onOpen={onOpen} emptyText="Chưa có điểm để xếp hạng." />
        <StudentShortList title="Học sinh cần quan tâm" icon={<ReportProblemRounded />} iconColor="#D93D42"
          items={attention} onOpen={onOpen} emptyText="Không có học sinh dưới trung bình hay hạnh kiểm yếu." />
      </Box>

      <Box sx={{ textAlign: 'center' }}>
        <Button variant="outlined" endIcon={<ArrowForwardRounded />} onClick={onShowDetail}>
          Xem danh sách chi tiết {rows.length} học sinh
        </Button>
      </Box>
    </Box>
  );
}

/* ═══════════════ CHI TIẾT ═══════════════ */
function HomeroomDetail({ rows, query, setQuery, expandedId, setExpandedId, navigate }) {
  const t = useTokens();
  const q = query.trim().toLowerCase();
  const filtered = q ? rows.filter((r) => `${r.name} ${r.studentCode || ''}`.toLowerCase().includes(q)) : rows;
  const ruledTable = {
    '& .MuiTableCell-root': { borderRight: `1px solid ${t.border}` },
    '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
  };

  return (
    <Section
      title={`Danh sách học sinh (${filtered.length}${q ? `/${rows.length}` : ''})`}
      subtitle="Mở mũi tên để xem bảng điểm; dùng nút bên phải để xem chi tiết học tập hoặc hồ sơ học sinh"
      noPadding
      actions={
        <TextField size="small" placeholder="Tìm tên, mã học sinh" value={query} onChange={(e) => setQuery(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> }}
          sx={{ minWidth: 240 }} />
      }
    >
      <TableContainer>
        <Table sx={ruledTable}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 40, px: 1 }} />
              <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
              <TableCell>Mã HS</TableCell>
              <TableCell>Họ và tên</TableCell>
              <TableCell align="center">Ngày sinh</TableCell>
              <TableCell align="center">Giới tính</TableCell>
              <TableCell align="center">Học lực</TableCell>
              <TableCell align="center">Hạnh kiểm</TableCell>
              <TableCell align="center" sx={{ width: 96 }}>Thao tác</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6, color: t.muted }}>
                {rows.length ? 'Không tìm thấy học sinh phù hợp' : 'Lớp chưa có học sinh'}
              </TableCell></TableRow>
            ) : filtered.map((s, idx) => {
              const isExpanded = expandedId === s.studentId;
              return (
                <Fragment key={s.studentId}>
                  <TableRow hover onClick={() => setExpandedId(isExpanded ? null : s.studentId)}
                    sx={{ cursor: 'pointer', backgroundColor: isExpanded ? t.primarySoft : 'transparent' }}>
                    <TableCell sx={{ px: 1 }}>
                      <IconButton size="small" aria-label="Xem bảng điểm" sx={{ color: t.muted, transform: isExpanded ? 'rotate(180deg)' : 'none' }}>
                        <KeyboardArrowDownRounded fontSize="small" />
                      </IconButton>
                    </TableCell>
                    <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{idx + 1}</TableCell>
                    <TableCell className="tabular" sx={{ color: t.muted }}>{s.studentCode || '—'}</TableCell>
                    <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{s.name}</TableCell>
                    <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{formatDate(s.dateOfBirth)}</TableCell>
                    <TableCell align="center" sx={{ color: t.muted }}>{genderLabel(s.gender)}</TableCell>
                    <TableCell align="center">
                      {s.avg != null
                        ? <Tag tone={s.rank?.tone}><span className="tabular">{s.avg.toFixed(1)}</span>&nbsp;— {s.rank?.label}</Tag>
                        : <Typography variant="caption" sx={{ color: t.faint }}>—</Typography>}
                    </TableCell>
                    <TableCell align="center">
                      {s.conduct
                        ? <Tag tone={CONDUCT[s.conduct]?.tone}>{CONDUCT[s.conduct]?.label || s.conduct}</Tag>
                        : <Typography variant="caption" sx={{ color: t.faint }}>Chưa đánh giá</Typography>}
                    </TableCell>
                    <TableCell align="center" sx={{ whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="Chi tiết học tập">
                        <IconButton size="small" onClick={() => navigate(`/teacher/students/${s.studentId}`)} sx={{ color: t.primary }}>
                          <PersonSearchOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Hồ sơ học sinh">
                        <IconButton size="small" onClick={() => navigate(`/teacher/students/${s.studentId}/profile`)} sx={{ color: t.primary }}>
                          <BadgeOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>

                  <TableRow>
                    <TableCell colSpan={9} sx={{ p: 0, borderBottom: isExpanded ? undefined : 'none' }}>
                      <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                        <Box sx={{ px: 3, py: 2, backgroundColor: t.subtle }}>
                          {s.grades.length === 0 ? (
                            <EmptyState title="Chưa có dữ liệu điểm cho học sinh này" sx={{ py: 3 }} />
                          ) : (
                            <>
                              <Typography variant="h6" sx={{ color: t.ink, fontSize: '0.95rem', mb: 1.25 }}>
                                Bảng điểm — {s.name}
                              </Typography>
                              <Box sx={{ border: `1px solid ${t.border}`, borderRadius: 2, overflow: 'hidden', backgroundColor: t.paper }}>
                                <Table size="small" sx={ruledTable}>
                                  <TableHead>
                                    <TableRow>
                                      <TableCell>Môn học</TableCell>
                                      <TableCell align="center">TX 1</TableCell>
                                      <TableCell align="center">TX 2</TableCell>
                                      <TableCell align="center">Giữa kỳ</TableCell>
                                      <TableCell align="center">Cuối kỳ</TableCell>
                                      <TableCell align="center">TB môn</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {s.grades.map((g) => (
                                      <TableRow key={g.gradeId}>
                                        <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{g.subjectName}</TableCell>
                                        <TableCell align="center" className="tabular">{formatScore(g.oralScore)}</TableCell>
                                        <TableCell align="center" className="tabular">{formatScore(g.quiz15Score)}</TableCell>
                                        <TableCell align="center" className="tabular">{formatScore(g.midtermScore)}</TableCell>
                                        <TableCell align="center" className="tabular">{formatScore(g.finalScore)}</TableCell>
                                        <TableCell align="center" className="tabular" sx={{ fontWeight: 700, color: gradeColor(g.averageScore, t) }}>
                                          {formatScore(g.averageScore)}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </Box>
                            </>
                          )}
                        </Box>
                      </Collapse>
                    </TableCell>
                  </TableRow>
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  );
}
