import { useCallback, useEffect, useState } from 'react';
import {
  Box, Button, MenuItem, Tab, Tabs, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { RefreshRounded } from '@mui/icons-material';
import { PageHeader, Section, EmptyState, Tag } from '../../components/ui';
import { StatusTag, ReasonDialog } from '../../components/feature';
import { BOOKING_STATUS, fmtDate, fmtDateTime, periodRange, useToast } from '../../components/featureUtils';
import { roomService, errMsg } from '../../services/featureServices';
import { useConfirm } from '../../context/useConfirm';
import { useTokens } from '../../theme/tokens';
import PageIcon from '@mui/icons-material/FactCheckOutlined';

const CHANGE_STATUS = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'error' },
  CANCELLED: { label: 'Đã rút', tone: 'muted' },
};

/** Admin duyệt yêu cầu mượn phòng và đề xuất đổi phòng của giáo viên. */
export default function RoomRequests() {
  const [tab, setTab] = useState(0);
  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline="Quản trị · Phòng học" title="Duyệt yêu cầu phòng"
        subtitle="Khi duyệt, hệ thống khóa phòng và kiểm tra lại thời khóa biểu cùng các lượt mượn đã duyệt để tránh trùng phòng." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Mượn phòng" />
        <Tab label="Đề xuất đổi phòng" />
      </Tabs>
      {tab === 0 ? <Bookings /> : <ChangeRequests />}
    </Box>
  );
}

function Bookings() {
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [status, setStatus] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [reasonState, setReasonState] = useState(null);
  const load = useCallback(() => roomService.bookings(status).then(setRows).catch((e) => toast.error(errMsg(e))), [status, toast]);
  useEffect(() => { load(); }, [load]);

  const approve = async (b) => {
    const warn = b.warnings?.length ? `\nLưu ý: ${b.warnings.join('; ')}` : '';
    if (!await confirm({ title: 'Duyệt mượn phòng?', content: `${b.teacherName} mượn ${b.roomName} ngày ${fmtDate(b.date)} (${periodRange(b.periodFrom, b.periodTo)}).${warn}`, confirmText: 'Duyệt' })) return;
    try { await roomService.approveBooking(b.bookingId); toast.ok('Đã duyệt'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const reject = (b) => setReasonState({
    title: 'Từ chối yêu cầu mượn phòng', label: 'Lý do từ chối (bắt buộc)', confirmText: 'Từ chối', color: 'error',
    onSubmit: async (reason) => {
      try { await roomService.rejectBooking(b.bookingId, reason); toast.ok('Đã từ chối'); load(); } catch (e) { toast.error(errMsg(e)); throw e; }
    },
  });

  return (
    <Section title="Yêu cầu mượn phòng" noPadding actions={
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField select size="small" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(BOOKING_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
        <Button size="small" startIcon={<RefreshRounded />} onClick={load}>Làm mới</Button>
      </Box>
    }>
      {rows.length === 0 ? <EmptyState title="Không có yêu cầu" /> : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Giáo viên</TableCell><TableCell>Phòng</TableCell><TableCell>Thời gian</TableCell>
                <TableCell>Mục đích</TableCell><TableCell>Trạng thái</TableCell><TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((b) => (
                <TableRow key={b.bookingId} hover>
                  <TableCell>{b.teacherName}<Typography variant="caption" sx={{ display: 'block', color: t.muted }}>Gửi {fmtDateTime(b.createdAt)}</Typography></TableCell>
                  <TableCell>{b.roomName}</TableCell>
                  <TableCell>{fmtDate(b.date)}<br />{periodRange(b.periodFrom, b.periodTo)}{b.attendees ? ` · ${b.attendees} người` : ''}</TableCell>
                  <TableCell sx={{ maxWidth: 260 }}>
                    {b.purpose}
                    {b.warnings?.map((w) => <Typography key={w} variant="caption" sx={{ display: 'block', color: t.warning }}>⚠ {w}</Typography>)}
                    {b.rejectionReason && <Typography variant="caption" sx={{ display: 'block', color: t.error }}>Lý do: {b.rejectionReason}</Typography>}
                  </TableCell>
                  <TableCell><StatusTag map={BOOKING_STATUS} value={b.status} />{b.reviewedByName && <Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{b.reviewedByName}</Typography>}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {b.status === 'PENDING' && (<>
                      <Button size="small" onClick={() => approve(b)}>Duyệt</Button>
                      <Button size="small" color="error" onClick={() => reject(b)}>Từ chối</Button>
                    </>)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <ReasonDialog state={reasonState} onClose={() => setReasonState(null)} />
      {toast.node}
    </Section>
  );
}

function ChangeRequests() {
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const [status, setStatus] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [reasonState, setReasonState] = useState(null);
  const load = useCallback(() => roomService.changeRequests(status).then(setRows).catch((e) => toast.error(errMsg(e))), [status, toast]);
  useEffect(() => { load(); }, [load]);

  const approve = async (r) => {
    if (!await confirm({ title: 'Duyệt đổi phòng?', content: `${r.scheduleLabel}: ${r.currentRoomName || 'Chưa xếp phòng'} → ${r.toRoomName}. Thời khóa biểu sẽ được cập nhật và lớp, GV được thông báo.`, confirmText: 'Duyệt' })) return;
    try { await roomService.approveChange(r.requestId); toast.ok('Đã duyệt và cập nhật TKB'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const reject = (r) => setReasonState({
    title: 'Từ chối đề xuất đổi phòng', label: 'Lý do từ chối (bắt buộc)', confirmText: 'Từ chối', color: 'error',
    onSubmit: async (reason) => {
      try { await roomService.rejectChange(r.requestId, reason); toast.ok('Đã từ chối'); load(); } catch (e) { toast.error(errMsg(e)); throw e; }
    },
  });

  return (
    <Section title="Đề xuất đổi phòng" noPadding actions={
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField select size="small" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">Tất cả</MenuItem>
          {Object.entries(CHANGE_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
        </TextField>
        <Button size="small" startIcon={<RefreshRounded />} onClick={load}>Làm mới</Button>
      </Box>
    }>
      {rows.length === 0 ? <EmptyState title="Không có đề xuất" /> : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Tiết học</TableCell><TableCell>Đổi phòng</TableCell><TableCell>Giáo viên · Lý do</TableCell>
                <TableCell>Trạng thái</TableCell><TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.requestId} hover>
                  <TableCell sx={{ maxWidth: 280 }}>{r.scheduleLabel}</TableCell>
                  <TableCell>
                    {r.fromRoomName || 'Chưa xếp phòng'} → <b>{r.toRoomName}</b>
                    {r.stale && <Typography variant="caption" sx={{ display: 'block', color: t.error }}>Lỗi thời: phòng hiện tại đã là {r.currentRoomName || 'chưa xếp phòng'}</Typography>}
                  </TableCell>
                  <TableCell>{r.teacherName}<Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{r.reason}</Typography></TableCell>
                  <TableCell>
                    <StatusTag map={CHANGE_STATUS} value={r.status} />
                    {r.rejectionReason && <Typography variant="caption" sx={{ display: 'block', color: t.error }}>{r.rejectionReason}</Typography>}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {r.status === 'PENDING' && (<>
                      <Button size="small" disabled={r.stale} onClick={() => approve(r)}>Duyệt</Button>
                      <Button size="small" color="error" onClick={() => reject(r)}>Từ chối</Button>
                    </>)}
                    {r.stale && <Tag tone="error">Không thể duyệt</Tag>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <ReasonDialog state={reasonState} onClose={() => setReasonState(null)} />
      {toast.node}
    </Section>
  );
}
