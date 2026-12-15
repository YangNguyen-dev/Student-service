import { useEffect, useState } from 'react';
import { Box, MenuItem, TextField } from '@mui/material';
import { PageHeader, Section } from '../../components/ui';
import { AuditTable } from '../../components/feature';
import { AUDIT_TYPES, useToast } from '../../components/featureUtils';
import { announcementService, errMsg } from '../../services/featureServices';
import PageIcon from '@mui/icons-material/HistoryRounded';

/** Admin: nhật ký thao tác của các phân hệ phòng học, đơn nghỉ, hồ sơ, thông báo, nhắc việc. */
export default function AuditLogs() {
  const toast = useToast();
  const [type, setType] = useState('');
  const [limit, setLimit] = useState(200);
  const [rows, setRows] = useState([]);
  useEffect(() => {
    announcementService.auditLogs(type, limit).then(setRows).catch((e) => toast.error(errMsg(e)));
  }, [type, limit, toast]);
  return (
    <Box>
      <PageHeader icon={<PageIcon />} overline="Quản trị · Nhật ký" title="Nhật ký thao tác"
        subtitle="Ai làm gì, lúc nào: đổi phòng, duyệt đơn, sửa hồ sơ / kỷ luật, gửi và thu hồi thông báo." />
      <Section title="Nhật ký" subtitle={`${rows.length} bản ghi gần nhất`} noPadding actions={
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField select size="small" label="Phân hệ" value={type} onChange={(e) => setType(e.target.value)} sx={{ minWidth: 180 }}>
            <MenuItem value="">Tất cả</MenuItem>
            {Object.entries(AUDIT_TYPES).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="Số dòng" value={limit} onChange={(e) => setLimit(e.target.value)} sx={{ width: 100 }}>
            {[100, 200, 500].map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
          </TextField>
        </Box>
      }>
        <Box sx={{ px: 2, pb: 2 }}><AuditTable rows={rows} showEntity /></Box>
      </Section>
      {toast.node}
    </Box>
  );
}
