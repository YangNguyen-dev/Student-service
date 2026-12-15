import { useEffect, useState } from 'react';
import { studentService } from '../../services/studentService';
import {
  Box, Card, CircularProgress, Alert,
  Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
} from '@mui/material';
import { useTokens } from '../../theme/tokens';
import { PageHeader, EmptyState, Tag } from '../../components/ui';
import PageIcon from '@mui/icons-material/VerifiedOutlined';

const RATING_LABEL = {
  TOT: { label: 'Tốt', tone: 'success' },
  KHA: { label: 'Khá', tone: 'primary' },
  TB:  { label: 'Trung bình', tone: 'warning' },
  YEU: { label: 'Yếu', tone: 'accent' },
};

/** HS xem hạnh kiểm của mình qua các học kỳ. */
export default function StudentConduct() {
  const t = useTokens();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await studentService.getMyConduct();
        setList(data);
      } catch (e) {
        setError(e.response?.data?.message || 'Không tải được hạnh kiểm');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={32} /></Box>;

  return (
    <Box>
      <PageHeader icon={<PageIcon />}
        overline="Học sinh · Rèn luyện"
        title="Hạnh kiểm"
        subtitle={`Xếp loại hạnh kiểm theo từng học kỳ do giáo viên chủ nhiệm chấm${list.length ? ` · ${list.length} học kỳ đã xếp loại` : ''}.`}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: '28%' }}>Học kỳ</TableCell>
                <TableCell sx={{ width: 140 }}>Xếp loại</TableCell>
                <TableCell>Ghi chú của GVCN</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {list.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} sx={{ p: 0 }}>
                    <EmptyState title="Chưa có hạnh kiểm nào được chấm" />
                  </TableCell>
                </TableRow>
              ) : list.map((c) => {
                const info = RATING_LABEL[c.rating] || { label: c.rating, tone: 'muted' };
                return (
                  <TableRow key={c.conductId} hover>
                    <TableCell sx={{ color: t.ink, fontWeight: 600 }}>{c.semesterName}</TableCell>
                    <TableCell><Tag tone={info.tone}>{info.label}</Tag></TableCell>
                    <TableCell sx={{ color: t.muted }}>{c.note || '—'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
