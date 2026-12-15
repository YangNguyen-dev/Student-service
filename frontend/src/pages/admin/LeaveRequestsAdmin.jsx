import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, Grid, MenuItem, Tab, Tabs, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { FileDownloadRounded } from '@mui/icons-material';
import { PageHeader, Section, Stat, EmptyState } from '../../components/ui';
import { LEAVE_STATUS, LEAVE_TYPES, useToast } from '../../components/featureUtils';
import { leaveService, errMsg } from '../../services/featureServices';
import { adminService } from '../../services/adminService';
import { LeaveDetailDialog, LeaveTable } from '../shared/LeaveComponents';
import { useTokens } from '../../theme/tokens';
import PageIcon from '@mui/icons-material/EventNoteOutlined';

const EMPTY = { role: '', status: '', type: '', classId: '', from: '', to: '', q: '' };
const clean = (f) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v != null));

/** Admin: duyệt đơn nghỉ của giáo viên, tra cứu toàn bộ đơn, thống kê và xuất báo cáo. */
export default function LeaveRequestsAdmin() {
  const [tab, setTab] = useState(0);
  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline="Quản trị · Đơn nghỉ" title="Đơn nghỉ phép"
        subtitle="Admin duyệt đơn của giáo viên; đơn của học sinh do giáo viên chủ nhiệm duyệt. Duyệt đơn không tự thay đổi điểm danh hay phân công dạy thay." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Danh sách đơn" />
        <Tab label="Thống kê" />
      </Tabs>
      {tab === 0 ? <ListTab /> : <StatsTab />}
    </Box>
  );
}

function ListTab() {
  const toast = useToast();
  const [filters, setFilters] = useState({ ...EMPTY, role: 'TEACHER', status: 'PENDING' });
  const [classes, setClasses] = useState([]);
  const [rows, setRows] = useState([]);
  const [viewId, setViewId] = useState(null);

  useEffect(() => { adminService.getAllClassrooms().then((r) => setClasses(r || [])).catch(() => {}); }, []);
  const load = useCallback(() => leaveService.adminList(clean(filters)).then(setRows).catch((e) => toast.error(errMsg(e))), [filters, toast]);
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [load]);

  const f = (k) => ({ value: filters[k], onChange: (e) => setFilters({ ...filters, [k]: e.target.value }) });
  const exportCsv = () => leaveService.exportCsv(clean(filters)).catch((e) => toast.error(errMsg(e, 'Xuất báo cáo thất bại')));

  return (
    <Section title="Tra cứu đơn nghỉ" subtitle={`${rows.length} đơn`} noPadding
      actions={<Button size="small" startIcon={<FileDownloadRounded />} onClick={exportCsv}>Xuất CSV</Button>}>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', p: 2 }}>
        <TextField size="small" select label="Người gửi" sx={{ minWidth: 130 }} {...f('role')}>
          <MenuItem value="">Tất cả</MenuItem><MenuItem value="TEACHER">Giáo viên</MenuItem><MenuItem value="STUDENT">Học sinh</MenuItem>
        </TextField>
        <TextField size="small" select label="Trạng thái" sx={{ minWidth: 140 }} {...f('status')}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(LEAVE_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
        <TextField size="small" select label="Loại" sx={{ minWidth: 140 }} {...f('type')}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(LEAVE_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
        </TextField>
        <TextField size="small" select label="Lớp" sx={{ minWidth: 110 }} {...f('classId')}>
          <MenuItem value="">Tất cả</MenuItem>
          {classes.map((c) => <MenuItem key={c.classId} value={c.classId}>{c.classroomName}</MenuItem>)}
        </TextField>
        <TextField size="small" type="date" label="Từ ngày" InputLabelProps={{ shrink: true }} {...f('from')} />
        <TextField size="small" type="date" label="Đến ngày" InputLabelProps={{ shrink: true }} {...f('to')} />
        <TextField size="small" label="Tìm tên / mã / lý do" sx={{ minWidth: 200 }} {...f('q')} />
        <Button size="small" onClick={() => setFilters(EMPTY)}>Xóa lọc</Button>
      </Box>
      <LeaveTable rows={rows} showRequester onView={(l) => setViewId(l.leaveId)}
        actions={(l) => (l.canReview ? <Button size="small" variant="contained" onClick={() => setViewId(l.leaveId)}>Xử lý</Button> : null)} />
      <LeaveDetailDialog leaveId={viewId} onClose={() => setViewId(null)} onChanged={(msg) => { setViewId(null); toast.ok(msg); load(); }} />
      {toast.node}
    </Section>
  );
}

function StatsTab() {
  const t = useTokens();
  const toast = useToast();
  const [range, setRange] = useState({ from: '', to: '' });
  const [stats, setStats] = useState(null);
  useEffect(() => {
    leaveService.stats(clean(range)).then(setStats).catch((e) => toast.error(errMsg(e)));
  }, [range, toast]);

  const breakdown = (title, map, labelOf) => (
    <Section title={title}>
      {!map || !Object.keys(map).length ? <EmptyState /> : Object.entries(map).map(([k, v]) => (
        <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, borderBottom: `1px solid ${t.border}` }}>
          <Typography variant="body2">{labelOf(k)}</Typography>
          <Typography variant="body2" className="tabular" sx={{ fontWeight: 600 }}>{v}</Typography>
        </Box>
      ))}
    </Section>
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField size="small" type="date" label="Từ ngày" InputLabelProps={{ shrink: true }} value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <TextField size="small" type="date" label="Đến ngày" InputLabelProps={{ shrink: true }} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </Box>
      {!stats ? <EmptyState title="Đang tải…" /> : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}><Stat label="Tổng số đơn" value={stats.total} /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><Stat label="Chờ duyệt" value={stats.byStatus?.PENDING || 0} tone="warning" /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><Stat label="Đã duyệt" value={(stats.byStatus?.APPROVED || 0) + (stats.byStatus?.COMPLETED || 0)} tone="success" /></Grid>
          <Grid size={{ xs: 6, md: 3 }}><Stat label="Số ngày nghỉ được duyệt" value={stats.approvedDays} tone="primary" /></Grid>
          <Grid size={{ xs: 12, md: 4 }}>{breakdown('Theo trạng thái', stats.byStatus, (k) => LEAVE_STATUS[k]?.label || k)}</Grid>
          <Grid size={{ xs: 12, md: 4 }}>{breakdown('Theo loại nghỉ', stats.byType, (k) => LEAVE_TYPES[k] || k)}</Grid>
          <Grid size={{ xs: 12, md: 4 }}>{breakdown('Theo người gửi', stats.byRole, (k) => (k === 'TEACHER' ? 'Giáo viên' : 'Học sinh'))}</Grid>
          <Grid size={12}>
            <Section title="Nghỉ nhiều nhất (đơn được duyệt)" noPadding>
              {!stats.topRequesters?.length ? <EmptyState /> : (
                <Table size="small">
                  <TableHead><TableRow><TableCell>Họ tên</TableCell><TableCell align="right">Số đơn</TableCell><TableCell align="right">Số ngày</TableCell></TableRow></TableHead>
                  <TableBody>
                    {stats.topRequesters.map((r) => (
                      <TableRow key={r.userId}><TableCell>{r.name}</TableCell><TableCell align="right">{r.requests}</TableCell><TableCell align="right">{r.days}</TableCell></TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Section>
          </Grid>
        </Grid>
      )}
      {toast.node}
    </Box>
  );
}
