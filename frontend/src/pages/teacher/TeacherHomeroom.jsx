import { useState, useEffect, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { teacherService } from '../../services/teacherService';
import {
  Box, Typography, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert, Grid, Collapse,
  IconButton, TextField, MenuItem, Tabs, Tab,
} from '@mui/material';
import { KeyboardArrowDownRounded } from '@mui/icons-material';
import { useTokens, gradeColor } from '../../theme/tokens';
import { PageHeader, Section, Stat, EmptyState, Tag } from '../../components/ui';
import { genderLabel } from '../../constants';

const formatDate = (d) => {
  if (!d) return '—';
  const parts = d.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return d;
};

const formatScore = (s) => (s != null ? s.toFixed(1) : '—');

const getRank = (avg) => {
  if (avg == null) return null;
  if (avg >= 8) return 'Giỏi';
  if (avg >= 6.5) return 'Khá';
  if (avg >= 5) return 'Trung Bình';
  return 'Yếu';
};

const rankTone = (avg) => {
  if (avg == null) return 'muted';
  if (avg >= 8) return 'success';
  if (avg >= 6.5) return 'primary';
  if (avg >= 5) return 'warning';
  return 'accent';
};

export default function TeacherHomeroom() {
  const t = useTokens();
  const navigate = useNavigate();
  const [homeroomClass, setHomeroomClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noHomeroom, setNoHomeroom] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');
  const [viewMode, setViewMode] = useState('basic');

  const loadGrades = async (semId) => {
    try {
      const grs = await teacherService.getHomeroomGrades(semId || undefined);
      setGrades(grs);
    } catch { /* ignore */ }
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
        const current = sems.find(s => s.isCurrent);
        if (current) setSelectedSemester(current.id);

        const teacherName = profile.fullName || profile.username;
        const found = classrooms.find((c) => c.homeroomTeacher === teacherName);
        if (found) {
          setHomeroomClass(found);
          const [sts, grs] = await Promise.all([
            teacherService.getStudentsByClass(found.classId),
            teacherService.getHomeroomGrades(current?.id || undefined),
          ]);
          setStudents(sts);
          setGrades(grs);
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
    await loadGrades(semId);
  };

  // Group grades by studentId
  const gradesByStudent = {};
  grades.forEach((g) => {
    if (!gradesByStudent[g.studentId]) gradesByStudent[g.studentId] = [];
    gradesByStudent[g.studentId].push(g);
  });

  const toggleExpand = (id) => setExpandedId(expandedId === id ? null : id);

  const currentSem = semesters.find(s => s.id === selectedSemester);

  // Bảng kẻ ô như sổ điểm giấy: có đường kẻ dọc mảnh giữa các cột
  const ruledTable = {
    '& .MuiTableCell-root': { borderRight: `1px solid ${t.border}` },
    '& .MuiTableCell-root:last-of-type': { borderRight: 0 },
  };

  if (loading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: t.muted }}>Đang tải dữ liệu lớp chủ nhiệm...</Typography>
    </Box>
  );

  const subtitle = homeroomClass
    ? `Lớp ${homeroomClass.classroomName}${currentSem ? ` · ${currentSem.name} — ${currentSem.academicYearName}` : ''}`
    : 'Không có lớp chủ nhiệm';

  return (
    <Box>
      <PageHeader
        overline="Giáo viên · Lớp chủ nhiệm"
        title="Lớp chủ nhiệm"
        subtitle={subtitle}
        actions={semesters.length > 0 && !noHomeroom && (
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

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      {noHomeroom ? (
        <Card>
          <EmptyState
            title="Bạn đang không chủ nhiệm lớp nào"
            hint="Hiện tại bạn chưa được phân công làm giáo viên chủ nhiệm."
          />
        </Card>
      ) : (
        <>
          {currentSem?.isGradeLocked && (
            <Alert severity="info" variant="outlined" sx={{ mb: 2, borderColor: t.border, color: t.ink, backgroundColor: t.paper }}>
              {currentSem.name} — {currentSem.academicYearName} đã khóa sổ điểm
              {currentSem.gradeLockDate ? ` (từ ngày ${formatDate(currentSem.gradeLockDate)})` : ''}.
            </Alert>
          )}

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Stat label="Lớp" value={homeroomClass?.classroomName || '—'} tone="primary" />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Stat label="Sĩ số" value={`${homeroomClass?.studentCount ?? students.length}/${homeroomClass?.maxStudents || '—'}`} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Stat label="Vai trò" value="GVCN" note="Giáo viên chủ nhiệm" />
            </Grid>
          </Grid>

          <Box sx={{ mb: 1.5 }}>
            <Tabs
              value={viewMode}
              onChange={(_, value) => setViewMode(value)}
              sx={{
                minHeight: 44,
                '& .MuiTab-root': { minHeight: 44, textTransform: 'none', fontWeight: 600, px: 2.5 },
              }}
            >
              <Tab value="basic" label="Thông tin cơ bản" />
              <Tab value="detail" label="Thông tin chi tiết" />
            </Tabs>
          </Box>

          <Section
            title={`Danh sách học sinh (${students.length})`}
            subtitle={viewMode === 'basic'
              ? 'Thông tin nhanh về lớp và học sinh'
              : 'Bấm vào tên học sinh để xem hồ sơ đầy đủ; mở mũi tên để xem bảng điểm'}
            noPadding
          >
            <TableContainer>
              <Table sx={ruledTable}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 40, px: 1 }}></TableCell>
                    <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
                    <TableCell>Mã HS</TableCell>
                    <TableCell>Họ và tên</TableCell>
                    <TableCell align="center">Ngày sinh</TableCell>
                    <TableCell align="center">Giới tính</TableCell>
                    <TableCell align="center">Xếp loại</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {students.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6, color: t.muted }}>Lớp chưa có học sinh</TableCell></TableRow>
                  ) : (
                    students.map((s, idx) => {
                      const studentGrades = gradesByStudent[s.studentId] || [];
                      const validAvgs = studentGrades.filter(g => g.averageScore != null).map(g => g.averageScore);
                      const overallAvg = validAvgs.length > 0 ? validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length : null;
                      const isExpanded = expandedId === s.studentId;
                      const rank = getRank(overallAvg);

                      return (
                        <Fragment key={s.studentId}>
                          <TableRow
                            hover
                            onClick={() => toggleExpand(s.studentId)}
                            sx={{
                              cursor: 'pointer',
                              backgroundColor: isExpanded ? t.primarySoft : 'transparent',
                            }}
                          >
                            <TableCell sx={{ px: 1 }}>
                              <IconButton size="small" sx={{ color: t.muted, transform: isExpanded ? 'rotate(180deg)' : 'none' }}>
                                <KeyboardArrowDownRounded fontSize="small" />
                              </IconButton>
                            </TableCell>
                            <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{idx + 1}</TableCell>
                            <TableCell className="tabular" sx={{ color: t.muted }}>{s.studentCode || '—'}</TableCell>
                            <TableCell>
                              <Typography
                                component="span"
                                sx={{ color: t.primary, fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                                title="Mở hồ sơ học sinh"
                                onClick={(e) => { e.stopPropagation(); navigate(`/teacher/students/${s.studentId}/profile`); }}>
                                {s.fullName || s.username}
                              </Typography>
                            </TableCell>
                            <TableCell align="center" className="tabular" sx={{ color: t.muted }}>{formatDate(s.dateOfBirth)}</TableCell>
                            <TableCell align="center" sx={{ color: t.muted }}>{genderLabel(s.gender)}</TableCell>
                            <TableCell align="center">
                              {overallAvg != null ? (
                                <Tag tone={rankTone(overallAvg)}>
                                  <span className="tabular">{overallAvg.toFixed(1)}</span>&nbsp;— {rank}
                                </Tag>
                              ) : (
                                <Typography variant="caption" sx={{ color: t.faint }}>—</Typography>
                              )}
                            </TableCell>
                          </TableRow>

                          {/* Expandable grades section */}
                          <TableRow>
                            <TableCell colSpan={7} sx={{ p: 0, borderBottom: isExpanded ? undefined : 'none' }}>
                              <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                                <Box sx={{ px: 3, py: 2, backgroundColor: t.subtle }}>
                                  {studentGrades.length === 0 ? (
                                    <EmptyState title="Chưa có dữ liệu điểm cho học sinh này" sx={{ py: 3 }} />
                                  ) : (
                                    <>
                                      <Typography variant="h6" sx={{ color: t.ink, fontSize: '0.95rem', mb: 1.25 }}>
                                        Bảng điểm — {s.fullName || s.username}
                                      </Typography>
                                      <Box sx={{ border: `1px solid ${t.border}`, borderRadius: '4px', overflow: 'hidden', backgroundColor: t.paper }}>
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
                                            {studentGrades.map((g) => (
                                              <TableRow key={g.gradeId}>
                                                <TableCell sx={{ color: t.ink, fontWeight: 500 }}>{g.subjectName}</TableCell>
                                                <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{formatScore(g.oralScore)}</TableCell>
                                                <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{formatScore(g.quiz15Score)}</TableCell>
                                                <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{formatScore(g.midtermScore)}</TableCell>
                                                <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{formatScore(g.finalScore)}</TableCell>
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
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Section>
        </>
      )}
    </Box>
  );
}
