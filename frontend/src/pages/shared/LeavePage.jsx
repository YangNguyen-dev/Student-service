import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Button, MenuItem, Tab, Tabs, TextField } from '@mui/material';
import { AddRounded } from '@mui/icons-material';
import { PageHeader, Section } from '../../components/ui';
import { LEAVE_STATUS, useToast } from '../../components/featureUtils';
import { leaveService, errMsg } from '../../services/featureServices';
import { useConfirm } from '../../context/useConfirm';
import { useAuth } from '../../context/useAuth';
import { LeaveDetailDialog, LeaveFormDialog, LeaveTable } from './LeaveComponents';
import PageIcon from '@mui/icons-material/EventNoteOutlined';

/**
 * Đơn nghỉ phép cho HS và GV: gửi/sửa/rút đơn của mình.
 * GV có thêm tab "Duyệt đơn học sinh" (đơn của HS lớp chủ nhiệm).
 */
export default function LeavePage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';
  const [params, setParams] = useSearchParams();
  const tab = isTeacher && params.get('tab') === 'review' ? 1 : 0;
  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline={isTeacher ? 'Giáo viên · Đơn nghỉ' : 'Học sinh · Đơn nghỉ'} title="Đơn nghỉ phép"
        subtitle={isTeacher
          ? 'Đơn của giáo viên do Admin duyệt. Đơn của học sinh lớp chủ nhiệm do bạn duyệt.'
          : 'Đơn của học sinh do giáo viên chủ nhiệm duyệt. Chỉ sửa hoặc rút được đơn đang chờ duyệt / cần bổ sung.'} />
      {isTeacher && (
        <Tabs value={tab} onChange={(_, v) => setParams(v === 1 ? { tab: 'review' } : {})} sx={{ mb: 2 }}>
          <Tab label="Đơn nghỉ của tôi" />
          <Tab label="Duyệt đơn học sinh" />
        </Tabs>
      )}
      {tab === 0 ? <MyLeaves /> : <ReviewQueue />}
    </Box>
  );
}

function MyLeaves() {
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [formState, setFormState] = useState({ open: false, leave: null });
  const [viewId, setViewId] = useState(null);
  const load = useCallback(() => leaveService.mine().then(setRows).catch((e) => toast.error(errMsg(e))), [toast]);
  useEffect(() => { load(); }, [load]);

  const cancel = async (l) => {
    if (!await confirm({ title: 'Rút đơn nghỉ?', content: `Rút đơn #${l.leaveId}. Đơn đã rút không thể khôi phục.`, confirmText: 'Rút đơn', severity: 'warning' })) return;
    try { await leaveService.cancel(l.leaveId); toast.ok('Đã rút đơn'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Section title="Đơn nghỉ của tôi" noPadding
      actions={<Button size="small" variant="contained" startIcon={<AddRounded />} onClick={() => setFormState({ open: true, leave: null })}>Gửi đơn mới</Button>}>
      <LeaveTable rows={rows} onView={(l) => setViewId(l.leaveId)} actions={(l) => (<>
        {l.canEdit && <Button size="small" onClick={() => setFormState({ open: true, leave: l })}>{l.status === 'NEED_ADDITIONAL_INFO' ? 'Bổ sung' : 'Sửa'}</Button>}
        {l.canCancel && <Button size="small" color="warning" onClick={() => cancel(l)}>Rút</Button>}
      </>)} />
      <LeaveFormDialog open={formState.open} leave={formState.leave} onClose={() => setFormState({ open: false, leave: null })}
        onSaved={(msg) => { setFormState({ open: false, leave: null }); toast.ok(msg); load(); }} />
      <LeaveDetailDialog leaveId={viewId} onClose={() => setViewId(null)} onChanged={(msg) => { setViewId(null); toast.ok(msg); load(); }} />
      {toast.node}
    </Section>
  );
}

function ReviewQueue() {
  const toast = useToast();
  const [status, setStatus] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [viewId, setViewId] = useState(null);
  const load = useCallback(() => leaveService.reviewQueue(status).then(setRows).catch((e) => toast.error(errMsg(e))), [status, toast]);
  useEffect(() => { load(); }, [load]);
  return (
    <Section title="Đơn của học sinh lớp chủ nhiệm" noPadding actions={
      <TextField select size="small" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 160 }}>
        <MenuItem value="">Tất cả</MenuItem>
        {Object.entries(LEAVE_STATUS).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
      </TextField>
    }>
      <LeaveTable rows={rows} showRequester onView={(l) => setViewId(l.leaveId)}
        actions={(l) => (l.canReview ? <Button size="small" variant="contained" onClick={() => setViewId(l.leaveId)}>Xử lý</Button> : null)} />
      <LeaveDetailDialog leaveId={viewId} onClose={() => setViewId(null)} onChanged={(msg) => { setViewId(null); toast.ok(msg); load(); }} />
      {toast.node}
    </Section>
  );
}
