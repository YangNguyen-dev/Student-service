import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, MenuItem,
  Tab, Tabs, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { AddRounded, EditRounded, VerifiedRounded, VisibilityRounded } from '@mui/icons-material';
import { EmptyState, PageHeader, Section, Tag } from '../../components/ui';
import { AuditTable, FileField, ReasonDialog } from '../../components/feature';
import { fmtDate, fmtDateTime, useToast } from '../../components/featureUtils';
import { profileService, openFile, errMsg } from '../../services/featureServices';
import { useConfirm } from '../../context/useConfirm';
import { useTokens } from '../../theme/tokens';
import PageIcon from '@mui/icons-material/BadgeOutlined';

// ===== Định nghĩa trường theo nhóm =====
const F = (key, label, type = 'text', opts = {}) => ({ key, label, type, ...opts });
const SECTIONS = {
  record: {
    label: 'Lý lịch',
    fields: [
      F('ethnicity', 'Dân tộc'), F('nationality', 'Quốc tịch'), F('religion', 'Tôn giáo'), F('placeOfBirth', 'Nơi sinh'),
      F('hometown', 'Quê quán'), F('citizenId', 'Số CCCD / định danh'), F('citizenIdIssuedDate', 'Ngày cấp', 'date'),
      F('citizenIdIssuedPlace', 'Nơi cấp'), F('permanentAddress', 'Địa chỉ thường trú', 'text', { full: true }),
      F('currentAddress', 'Chỗ ở hiện tại', 'text', { full: true }), F('unionJoinDate', 'Ngày vào Đoàn', 'date'),
      F('classPosition', 'Chức vụ trong lớp'),
    ],
  },
  admission: {
    label: 'Tuyển sinh',
    fields: [
      F('admissionYear', 'Năm trúng tuyển', 'number'), F('admissionGrade', 'Khối nhập học', 'number'),
      F('admissionMethod', 'Phương thức tuyển sinh'), F('admissionPreference', 'Nguyện vọng trúng tuyển'),
      F('admissionScore', 'Điểm xét tuyển', 'number'), F('priorityScore', 'Điểm ưu tiên / khuyến khích', 'number'),
      F('admissionScoreDetail', 'Điểm thành phần', 'text', { full: true }), F('juniorHighSchool', 'Trường THCS'),
      F('juniorHighGraduationYear', 'Năm tốt nghiệp THCS', 'number'), F('enrollmentDate', 'Ngày nhập học', 'date'),
      F('enrollmentStatus', 'Tình trạng học tập'),
    ],
  },
  contact: {
    label: 'Liên lạc',
    fields: [
      F('phone', 'Số điện thoại'), F('schoolEmail', 'Email trường'), F('personalEmail', 'Email cá nhân'),
      F('emergencyContactName', 'Người liên hệ khẩn cấp'), F('emergencyContactRelation', 'Quan hệ'),
      F('emergencyContactPhone', 'SĐT liên hệ khẩn cấp'),
    ],
  },
  circumstance: {
    label: 'Hoàn cảnh gia đình',
    fields: [
      F('householdSize', 'Số thành viên hộ', 'number'), F('siblingsCount', 'Số anh chị em', 'number'),
      F('circumstanceLevel', 'Mức hoàn cảnh (VD: bình thường, cận nghèo, hộ nghèo)'), F('policyCategory', 'Diện chính sách'),
      F('circumstanceNote', 'Ghi chú hoàn cảnh', 'text', { full: true, multiline: true }),
    ],
  },
};
const RELATIONSHIPS = { FATHER: 'Cha', MOTHER: 'Mẹ', GUARDIAN: 'Người giám hộ', OTHER: 'Khác' };
const VERIFY = {
  DRAFT: { label: 'Chưa xác minh', tone: 'muted' },
  NEED_UPDATE: { label: 'Cần cập nhật', tone: 'warning' },
  VERIFIED: { label: 'Đã xác minh', tone: 'success' },
};
const TAB_KEYS = ['record', 'admission', 'contact', 'family', 'circumstance', 'rewards', 'discipline', 'history'];

/**
 * Hồ sơ học sinh THPT. studentId = null → hồ sơ của chính HS đăng nhập.
 * Quyền hiển thị/sửa lấy từ view.permissions do backend tính.
 */
export default function StudentRecord({ studentId = null, overline, hideHeader = false }) {
  const t = useTokens();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState(null);
  const [error, setError] = useState('');
  const [reasonState, setReasonState] = useState(null);

  const load = useCallback(() => {
    const p = studentId ? profileService.view(studentId) : profileService.me();
    return p.then((v) => { setView(v); setError(''); }).catch((e) => setError(errMsg(e, 'Không tải được hồ sơ')));
  }, [studentId]);
  useEffect(() => { load(); }, [load]);

  const perm = view?.permissions;
  const tabs = useMemo(() => TAB_KEYS.filter((k) => {
    if (k === 'circumstance') return perm?.canViewCircumstances;
    if (k === 'discipline') return perm?.canViewDiscipline;
    if (k === 'history') return perm?.canVerify;
    return true;
  }), [perm]);
  const requested = params.get('tab');
  const tab = tabs.includes(requested) ? requested : 'record';
  const setTab = (k) => { const next = new URLSearchParams(params); next.set('tab', k); setParams(next, { replace: true }); };

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!view) return <EmptyState title="Đang tải hồ sơ…" />;
  const sid = view.studentId;
  const status = VERIFY[view.verificationStatus] || VERIFY.DRAFT;

  const saveProfile = async (patch) => {
    const data = { ...view.profile, ...patch };
    const v = studentId ? await profileService.update(sid, data) : await profileService.updateMe(data);
    setView(v);
    toast.ok(perm.viewerKind === 'SELF' ? 'Đã lưu. Hồ sơ sẽ được GVCN xác minh lại.' : 'Đã lưu hồ sơ');
  };
  const setStatus = async (s, note) => {
    try { setView(await profileService.setStatus(sid, s, note)); toast.ok(s === 'VERIFIED' ? 'Đã xác minh hồ sơ' : 'Đã yêu cầu học sinh cập nhật'); } catch (e) { toast.error(errMsg(e)); throw e; }
  };

  return (
    <Box>
      {!hideHeader && (
        <PageHeader icon={<PageIcon />} overline={overline || 'Hồ sơ học sinh'} title={view.fullName}
          subtitle={[view.studentCode, view.className && `Lớp ${view.className}`, view.homeroomTeacherName && `GVCN ${view.homeroomTeacherName}`].filter(Boolean).join(' · ')}
          actions={perm.canVerify && (<>
            <Button onClick={() => setReasonState({
              title: 'Yêu cầu học sinh cập nhật hồ sơ', label: 'Nội dung cần cập nhật', confirmText: 'Gửi yêu cầu', color: 'warning',
              onSubmit: (note) => setStatus('NEED_UPDATE', note),
            })}>Yêu cầu cập nhật</Button>
            <Button variant="contained" startIcon={<VerifiedRounded />} onClick={() => setStatus('VERIFIED', null).catch(() => {})}>Xác minh hồ sơ</Button>
          </>)} />
      )}
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1.5, flexWrap: 'wrap' }}>
        <Tag tone={status.tone}>{status.label}</Tag>
        {view.verifiedByName && view.verificationStatus === 'VERIFIED' && (
          <Typography variant="caption" sx={{ color: t.muted }}>bởi {view.verifiedByName} · {fmtDateTime(view.verifiedAt)}</Typography>
        )}
        {view.updatedAt && <Typography variant="caption" sx={{ color: t.faint }}>Cập nhật {fmtDateTime(view.updatedAt)}</Typography>}
      </Box>
      {view.verificationStatus === 'NEED_UPDATE' && view.verificationNote && (
        <Alert severity="warning" sx={{ mb: 2 }}>Nhà trường đề nghị cập nhật: {view.verificationNote}</Alert>
      )}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 2 }}>
        {tabs.map((k) => <Tab key={k} value={k} label={{
          record: 'Lý lịch', admission: 'Tuyển sinh', contact: 'Liên lạc', family: 'Gia đình', circumstance: 'Hoàn cảnh',
          rewards: 'Khen thưởng', discipline: 'Kỷ luật', history: 'Nhật ký',
        }[k]} />)}
      </Tabs>

      {SECTIONS[tab] && (
        <ProfileSection key={tab} section={SECTIONS[tab]} data={view.profile}
          canEdit={tab === 'contact' ? perm.canEditContact : perm.canEditAll} onSave={saveProfile}
          note={tab === 'circumstance' ? 'Thông tin hạn chế: chỉ học sinh, GVCN và Admin được xem.' : null} />
      )}
      {tab === 'family' && <Guardians sid={sid} rows={view.guardians} canEdit={perm.viewerKind !== 'TEACHER'} onChanged={load} />}
      {tab === 'rewards' && <Rewards sid={sid} rows={view.rewards} canEdit={perm.canManageRewards} onChanged={load} />}
      {tab === 'discipline' && <Disciplines sid={sid} rows={view.disciplines || []} canEdit={perm.canManageDiscipline} onChanged={load} />}
      {tab === 'history' && <ProfileHistory sid={sid} />}
      <ReasonDialog state={reasonState} onClose={() => setReasonState(null)} />
      {toast.node}
    </Box>
  );
}

function ProfileSection({ section, data, canEdit, onSave, note }) {
  const t = useTokens();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const start = () => { setForm(Object.fromEntries(section.fields.map((f) => [f.key, data?.[f.key] ?? '']))); setEditing(true); };
  const save = async () => {
    setBusy(true);
    try {
      const patch = Object.fromEntries(section.fields.map((f) => {
        const v = form[f.key];
        if (v === '' || v == null) return [f.key, null];
        return [f.key, f.type === 'number' ? Number(v) : v];
      }));
      await onSave(patch);
      setEditing(false);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const show = (f) => {
    const v = data?.[f.key];
    if (v == null || v === '') return '—';
    return f.type === 'date' ? fmtDate(v) : String(v);
  };
  return (
    <Section title={section.label}
      actions={canEdit && (editing
        ? (<><Button size="small" onClick={() => setEditing(false)}>Hủy</Button><Button size="small" variant="contained" disabled={busy} onClick={save}>Lưu</Button></>)
        : <Button size="small" startIcon={<EditRounded />} onClick={start}>Chỉnh sửa</Button>)}>
      {note && <Alert severity="info" sx={{ mb: 2 }}>{note}</Alert>}
      <Grid container spacing={editing ? 2 : 1.5}>
        {section.fields.map((f) => (
          <Grid key={f.key} size={{ xs: 12, sm: f.full ? 12 : 6 }}>
            {editing ? (
              <TextField fullWidth size="small" label={f.label} type={f.type} value={form[f.key]} multiline={f.multiline} minRows={f.multiline ? 3 : undefined}
                InputLabelProps={f.type === 'date' ? { shrink: true } : undefined} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            ) : (
              <Box sx={{ borderBottom: `1px solid ${t.border}`, pb: 1 }}>
                <Typography variant="caption" sx={{ color: t.muted }}>{f.label}</Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{show(f)}</Typography>
              </Box>
            )}
          </Grid>
        ))}
      </Grid>
      {toast.node}
    </Section>
  );
}

// ===== Gia đình =====
const EMPTY_GUARDIAN = { relationship: 'FATHER', fullName: '', birthYear: '', occupation: '', workplace: '', phone: '', email: '', address: '', primaryContact: false };

function Guardians({ sid, rows, canEdit, onChanged }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [form, setForm] = useState(null);
  const save = async () => {
    try {
      const body = { ...form, birthYear: form.birthYear === '' ? null : Number(form.birthYear) };
      if (form.guardianId) await profileService.updateGuardian(sid, form.guardianId, body); else await profileService.addGuardian(sid, body);
      setForm(null); toast.ok('Đã lưu thông tin gia đình'); onChanged();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (g) => {
    if (!await confirm({ title: 'Xóa người thân?', content: `Xóa ${g.fullName} khỏi hồ sơ?`, confirmText: 'Xóa', severity: 'error' })) return;
    try { await profileService.deleteGuardian(sid, g.guardianId); toast.ok('Đã xóa'); onChanged(); } catch (e) { toast.error(errMsg(e)); }
  };
  const field = (k, label, extra = {}) => (
    <Grid size={{ xs: 12, sm: extra.full ? 12 : 6 }}>
      <TextField fullWidth size="small" label={label} value={form[k] ?? ''} type={extra.type} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    </Grid>
  );
  return (
    <Section title="Cha mẹ / người giám hộ" noPadding
      actions={canEdit && <Button size="small" startIcon={<AddRounded />} onClick={() => setForm({ ...EMPTY_GUARDIAN })}>Thêm</Button>}>
      {!rows?.length ? <EmptyState title="Chưa có thông tin gia đình" /> : (
        <Table size="small">
          <TableHead><TableRow><TableCell>Quan hệ</TableCell><TableCell>Họ tên</TableCell><TableCell>Nghề nghiệp</TableCell><TableCell>Liên hệ</TableCell>{canEdit && <TableCell />}</TableRow></TableHead>
          <TableBody>
            {rows.map((g) => (
              <TableRow key={g.guardianId}>
                <TableCell>{RELATIONSHIPS[g.relationship]}{g.primaryContact && <Box><Tag tone="primary">Liên hệ chính</Tag></Box>}</TableCell>
                <TableCell>{g.fullName}{g.birthYear && <Typography variant="caption" sx={{ display: 'block' }}>Sinh năm {g.birthYear}</Typography>}</TableCell>
                <TableCell>{g.occupation || '—'}{g.workplace && <Typography variant="caption" sx={{ display: 'block' }}>{g.workplace}</Typography>}</TableCell>
                <TableCell>{g.phone || '—'}{g.email && <Typography variant="caption" sx={{ display: 'block' }}>{g.email}</Typography>}</TableCell>
                {canEdit && <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Button size="small" onClick={() => setForm({ ...EMPTY_GUARDIAN, ...g, birthYear: g.birthYear ?? '' })}>Sửa</Button>
                  <Button size="small" color="error" onClick={() => remove(g)}>Xóa</Button>
                </TableCell>}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {form && (
        <Dialog open onClose={() => setForm(null)} maxWidth="sm" fullWidth>
          <DialogTitle>{form.guardianId ? 'Sửa thông tin người thân' : 'Thêm người thân'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select fullWidth size="small" label="Quan hệ" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })}>
                  {Object.entries(RELATIONSHIPS).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              {field('fullName', 'Họ tên')}
              {field('birthYear', 'Năm sinh', { type: 'number' })}
              {field('occupation', 'Nghề nghiệp')}
              {field('workplace', 'Nơi làm việc')}
              {field('phone', 'Số điện thoại')}
              {field('email', 'Email')}
              {field('address', 'Địa chỉ', { full: true })}
              <Grid size={12}>
                <FormControlLabel control={<Checkbox checked={!!form.primaryContact} onChange={(e) => setForm({ ...form, primaryContact: e.target.checked })} />}
                  label="Người liên hệ chính (chỉ một người)" />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)}>Hủy</Button>
            <Button variant="contained" disabled={!form.fullName.trim()} onClick={save}>Lưu</Button>
          </DialogActions>
        </Dialog>
      )}
      {toast.node}
    </Section>
  );
}

// ===== Năm học cho form =====
function useAcademicYears(enabled) {
  const [years, setYears] = useState([]);
  useEffect(() => { if (enabled) profileService.academicYears().then(setYears).catch(() => setYears([])); }, [enabled]);
  return years;
}

function YearSelect({ years, value, onChange }) {
  return (
    <TextField select fullWidth size="small" label="Năm học" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}>
      <MenuItem value="">—</MenuItem>
      {years.map((y) => <MenuItem key={y.id} value={y.id}>{y.name}</MenuItem>)}
    </TextField>
  );
}

// ===== Khen thưởng =====
const EMPTY_REWARD = { title: '', rewardForm: '', field: '', level: '', academicYearId: null, awardDate: '', issuedBy: '', note: '', removeEvidence: false };

function Rewards({ sid, rows, canEdit, onChanged }) {
  const t = useTokens();
  const toast = useToast();
  const confirm = useConfirm();
  const years = useAcademicYears(canEdit);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const open = (r) => { setFile(null); setForm(r ? { ...EMPTY_REWARD, ...r, awardDate: r.awardDate || '' } : { ...EMPTY_REWARD }); };
  const save = async () => {
    try {
      const { rewardId, ...rest } = form;
      const data = {
        title: rest.title, rewardForm: rest.rewardForm || null, field: rest.field || null, level: rest.level || null,
        academicYearId: rest.academicYearId, awardDate: rest.awardDate || null, issuedBy: rest.issuedBy || null,
        note: rest.note || null, removeEvidence: rest.removeEvidence,
      };
      await profileService.saveReward(sid, rewardId, data, file);
      setForm(null); toast.ok('Đã lưu khen thưởng'); onChanged();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (r) => {
    if (!await confirm({ title: 'Xóa khen thưởng?', content: `Xóa "${r.title}"?`, confirmText: 'Xóa', severity: 'error' })) return;
    try { await profileService.deleteReward(sid, r.rewardId); toast.ok('Đã xóa'); onChanged(); } catch (e) { toast.error(errMsg(e)); }
  };
  const tf = (k, label, extra = {}) => (
    <Grid size={{ xs: 12, sm: extra.full ? 12 : 6 }}>
      <TextField fullWidth size="small" label={label} type={extra.type} value={form[k] ?? ''} InputLabelProps={extra.type === 'date' ? { shrink: true } : undefined}
        multiline={extra.multiline} minRows={extra.multiline ? 2 : undefined} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    </Grid>
  );
  return (
    <Section title="Khen thưởng" noPadding actions={canEdit && <Button size="small" startIcon={<AddRounded />} onClick={() => open(null)}>Thêm</Button>}>
      {!rows?.length ? <EmptyState title="Chưa có khen thưởng" /> : (
        <Table size="small">
          <TableHead><TableRow><TableCell>Ngày</TableCell><TableCell>Danh hiệu / thành tích</TableCell><TableCell>Cấp</TableCell><TableCell>Năm học</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.rewardId}>
                <TableCell>{fmtDate(r.awardDate)}</TableCell>
                <TableCell>{r.title}<Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{[r.rewardForm, r.field, r.issuedBy].filter(Boolean).join(' · ')}</Typography></TableCell>
                <TableCell>{r.level || '—'}</TableCell>
                <TableCell>{r.academicYearName || '—'}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {r.evidenceName && <Button size="small" startIcon={<VisibilityRounded />} onClick={() => openFile(profileService.rewardEvidenceUrl(sid, r.rewardId)).catch((e) => toast.error(errMsg(e)))}>Minh chứng</Button>}
                  {canEdit && <><Button size="small" onClick={() => open(r)}>Sửa</Button><Button size="small" color="error" onClick={() => remove(r)}>Xóa</Button></>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {form && (
        <Dialog open onClose={() => setForm(null)} maxWidth="sm" fullWidth>
          <DialogTitle>{form.rewardId ? 'Sửa khen thưởng' : 'Thêm khen thưởng'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              {tf('title', 'Danh hiệu / thành tích', { full: true })}
              {tf('rewardForm', 'Hình thức (giấy khen, bằng khen…)')}
              {tf('field', 'Lĩnh vực')}
              {tf('level', 'Cấp (trường, quận, thành phố…)')}
              {tf('issuedBy', 'Đơn vị khen thưởng')}
              {tf('awardDate', 'Ngày khen thưởng', { type: 'date' })}
              <Grid size={{ xs: 12, sm: 6 }}><YearSelect years={years} value={form.academicYearId} onChange={(v) => setForm({ ...form, academicYearId: v })} /></Grid>
              {tf('note', 'Ghi chú', { full: true, multiline: true })}
              <Grid size={12}>
                <FileField file={file} onChange={setFile} label="Minh chứng (JPG, PNG, PDF ≤ 5MB)"
                  existingName={!form.removeEvidence ? form.evidenceName : null} onRemoveExisting={() => setForm({ ...form, removeEvidence: true })} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)}>Hủy</Button>
            <Button variant="contained" disabled={!form.title.trim()} onClick={save}>Lưu</Button>
          </DialogActions>
        </Dialog>
      )}
      {toast.node}
    </Section>
  );
}

// ===== Kỷ luật =====
const EMPTY_DISCIPLINE = {
  content: '', violationDate: '', field: '', actionTaken: '', decisionLevel: '', recordedBy: '', decidedBy: '', decisionDate: '',
  academicYearId: null, note: '', confirmedVerified: false, changeReason: '', removeEvidence: false,
};

function Disciplines({ sid, rows, canEdit, onChanged }) {
  const t = useTokens();
  const toast = useToast();
  const years = useAcademicYears(canEdit);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [reasonState, setReasonState] = useState(null);
  const [historyOf, setHistoryOf] = useState(null);
  const [history, setHistory] = useState([]);

  const open = (d) => {
    setFile(null);
    setForm(d ? { ...EMPTY_DISCIPLINE, ...d, violationDate: d.violationDate || '', decisionDate: d.decisionDate || '' } : { ...EMPTY_DISCIPLINE });
  };
  const save = async () => {
    try {
      const { disciplineId, ...r } = form;
      const data = {
        content: r.content, violationDate: r.violationDate || null, field: r.field || null, actionTaken: r.actionTaken,
        decisionLevel: r.decisionLevel || null, recordedBy: r.recordedBy || null, decidedBy: r.decidedBy || null,
        decisionDate: r.decisionDate || null, academicYearId: r.academicYearId, note: r.note || null,
        confirmedVerified: r.confirmedVerified, changeReason: r.changeReason || null, removeEvidence: r.removeEvidence,
      };
      await profileService.saveDiscipline(sid, disciplineId, data, file);
      setForm(null); toast.ok('Đã lưu hồ sơ kỷ luật'); onChanged();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const showHistory = (d) => {
    setHistoryOf(d);
    profileService.disciplineHistory(sid, d.disciplineId).then(setHistory).catch(() => setHistory([]));
  };
  const isEdit = !!form?.disciplineId;
  const canSave = form && form.content.trim() && form.actionTaken.trim() && form.violationDate
    && (isEdit ? form.changeReason.trim() : form.confirmedVerified);
  const tf = (k, label, extra = {}) => (
    <Grid size={{ xs: 12, sm: extra.full ? 12 : 6 }}>
      <TextField fullWidth size="small" label={label} type={extra.type} value={form[k] ?? ''} InputLabelProps={extra.type === 'date' ? { shrink: true } : undefined}
        multiline={extra.multiline} minRows={extra.multiline ? 2 : undefined} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
    </Grid>
  );

  return (
    <Section title="Kỷ luật" noPadding actions={canEdit && <Button size="small" startIcon={<AddRounded />} onClick={() => open(null)}>Ghi nhận vụ việc</Button>}>
      <Alert severity="info" sx={{ m: 2 }}>
        Thông tin hạn chế: chỉ GVCN và Admin được xem; học sinh không xem và không sửa được. Chỉ ghi nhận vụ việc đã xác minh; mọi chỉnh sửa đều được lưu nhật ký.
        Hệ thống không tự xếp loại hạnh kiểm từ dữ liệu này.
      </Alert>
      {!rows.length ? <EmptyState title="Không có vụ việc kỷ luật" /> : (
        <Table size="small">
          <TableHead><TableRow><TableCell>Ngày vi phạm</TableCell><TableCell>Nội dung</TableCell><TableCell>Hình thức xử lý</TableCell><TableCell>Quyết định</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {rows.map((d) => (
              <TableRow key={d.disciplineId}>
                <TableCell>{fmtDate(d.violationDate)}</TableCell>
                <TableCell sx={{ maxWidth: 280 }}>{d.content}{d.field && <Typography variant="caption" sx={{ display: 'block', color: t.muted }}>{d.field}</Typography>}</TableCell>
                <TableCell>{d.actionTaken}</TableCell>
                <TableCell>{[d.decisionLevel, d.decidedBy, d.decisionDate && fmtDate(d.decisionDate)].filter(Boolean).join(' · ') || '—'}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  {d.evidenceName && <Button size="small" onClick={() => openFile(profileService.disciplineEvidenceUrl(sid, d.disciplineId)).catch((e) => toast.error(errMsg(e)))}>Minh chứng</Button>}
                  <Button size="small" onClick={() => showHistory(d)}>Nhật ký</Button>
                  {canEdit && <>
                    <Button size="small" onClick={() => open(d)}>Sửa</Button>
                    <Button size="small" color="error" onClick={() => setReasonState({
                      title: 'Xóa vụ việc kỷ luật', label: 'Lý do xóa', confirmText: 'Xóa', color: 'error',
                      description: 'Việc xóa được lưu nhật ký kèm lý do.',
                      onSubmit: async (reason) => {
                        try { await profileService.deleteDiscipline(sid, d.disciplineId, reason); toast.ok('Đã xóa'); onChanged(); } catch (e) { toast.error(errMsg(e)); throw e; }
                      },
                    })}>Xóa</Button>
                  </>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {form && (
        <Dialog open onClose={() => setForm(null)} maxWidth="md" fullWidth>
          <DialogTitle>{isEdit ? 'Sửa hồ sơ kỷ luật' : 'Ghi nhận vụ việc kỷ luật'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0 }}>
              {tf('content', 'Nội dung vi phạm', { full: true, multiline: true })}
              {tf('violationDate', 'Ngày vi phạm', { type: 'date' })}
              {tf('field', 'Lĩnh vực')}
              {tf('actionTaken', 'Hình thức xử lý')}
              {tf('decisionLevel', 'Cấp quyết định')}
              {tf('recordedBy', 'Người lập biên bản')}
              {tf('decidedBy', 'Người ra quyết định')}
              {tf('decisionDate', 'Ngày quyết định', { type: 'date' })}
              <Grid size={{ xs: 12, sm: 6 }}><YearSelect years={years} value={form.academicYearId} onChange={(v) => setForm({ ...form, academicYearId: v })} /></Grid>
              {tf('note', 'Ghi chú', { full: true, multiline: true })}
              <Grid size={12}>
                <FileField file={file} onChange={setFile} label="Biên bản / quyết định (JPG, PNG, PDF ≤ 5MB)"
                  existingName={!form.removeEvidence ? form.evidenceName : null} onRemoveExisting={() => setForm({ ...form, removeEvidence: true })} />
              </Grid>
              {isEdit ? tf('changeReason', 'Lý do chỉnh sửa (bắt buộc)', { full: true }) : (
                <Grid size={12}>
                  <FormControlLabel control={<Checkbox checked={form.confirmedVerified} onChange={(e) => setForm({ ...form, confirmedVerified: e.target.checked })} />}
                    label="Tôi xác nhận vụ việc đã được xác minh đầy đủ" />
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)}>Hủy</Button>
            <Button variant="contained" disabled={!canSave} onClick={save}>Lưu</Button>
          </DialogActions>
        </Dialog>
      )}
      {historyOf && (
        <Dialog open onClose={() => setHistoryOf(null)} maxWidth="md" fullWidth>
          <DialogTitle>Nhật ký vụ việc #{historyOf.disciplineId}</DialogTitle>
          <DialogContent><AuditTable rows={history} /></DialogContent>
          <DialogActions><Button onClick={() => setHistoryOf(null)}>Đóng</Button></DialogActions>
        </Dialog>
      )}
      <ReasonDialog state={reasonState} onClose={() => setReasonState(null)} />
      {toast.node}
    </Section>
  );
}

function ProfileHistory({ sid }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { profileService.history(sid).then(setRows).catch(() => setRows([])); }, [sid]);
  return <Section title="Nhật ký thay đổi hồ sơ">{rows ? <AuditTable rows={rows} /> : <EmptyState title="Đang tải…" />}</Section>;
}
