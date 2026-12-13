import { useEffect, useMemo, useState } from 'react';
import { Autocomplete, Box, Button, Chip, MenuItem, TextField, Typography } from '@mui/material';
import { GroupsRounded } from '@mui/icons-material';
import { announcementService, errMsg } from '../../services/featureServices';
import { useTokens } from '../../theme/tokens';

const SCOPES = { ALL: 'Toàn trường', ROLE: 'Theo vai trò', GRADE: 'Theo khối', CLASS: 'Theo lớp', USER: 'Từng cá nhân' };
const ROLE_OPTS = { STUDENT: 'Học sinh', TEACHER: 'Giáo viên', ADMIN: 'Quản trị viên' };
const ROLE_SHORT = { STUDENT: 'HS', TEACHER: 'GV', ADMIN: 'Admin' };

/**
 * Chọn đối tượng nhận: value = { audienceScope, audienceValues: string[] }.
 * Giáo viên chỉ được chọn lớp mình dạy/chủ nhiệm hoặc từng cá nhân (backend kiểm tra lại).
 */
export default function AudiencePicker({ value, onChange, isAdmin }) {
  const t = useTokens();
  const [classes, setClasses] = useState([]);
  const [userQuery, setUserQuery] = useState('');
  const [userOpts, setUserOpts] = useState([]);
  const [known, setKnown] = useState({}); // userId → option (để hiện tên chip)
  const [preview, setPreview] = useState(null);
  const scope = value.audienceScope;
  const values = useMemo(() => value.audienceValues || [], [value.audienceValues]);
  const previewKey = `${scope}|${values.join(',')}`;
  const scopes = isAdmin ? Object.keys(SCOPES) : ['CLASS', 'USER'];

  useEffect(() => { announcementService.classOptions().then(setClasses).catch(() => setClasses([])); }, []);
  useEffect(() => {
    if (scope !== 'USER') return undefined;
    const h = setTimeout(() => {
      announcementService.userOptions(userQuery).then((opts) => {
        setUserOpts(opts);
        setKnown((k) => ({ ...k, ...Object.fromEntries(opts.map((o) => [String(o.userId), o])) }));
      }).catch(() => setUserOpts([]));
    }, 300);
    return () => clearTimeout(h);
  }, [userQuery, scope]);

  const set = (patch) => onChange({ ...value, ...patch });
  const toggle = (v) => set({ audienceValues: values.includes(v) ? values.filter((x) => x !== v) : [...values, v] });
  const selectedUsers = useMemo(() => values.map((id) => known[id] || { userId: Number(id), name: `Người dùng #${id}`, role: '' }), [values, known]);

  const runPreview = () => announcementService.preview(scope, values)
    .then((p) => setPreview({ ...p, key: previewKey })).catch((e) => setPreview({ error: errMsg(e), key: previewKey }));

  return (
    <Box>
      <TextField select fullWidth size="small" label="Gửi tới" value={scope || ''}
        onChange={(e) => set({ audienceScope: e.target.value, audienceValues: [] })}>
        {scopes.map((s) => <MenuItem key={s} value={s}>{SCOPES[s]}</MenuItem>)}
      </TextField>

      {scope === 'ROLE' && (
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
          {Object.entries(ROLE_OPTS).map(([k, v]) => (
            <Chip key={k} label={v} color={values.includes(k) ? 'primary' : 'default'} variant={values.includes(k) ? 'filled' : 'outlined'} onClick={() => toggle(k)} />
          ))}
        </Box>
      )}
      {scope === 'GRADE' && (
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
          {['10', '11', '12'].map((g) => (
            <Chip key={g} label={`Khối ${g}`} color={values.includes(g) ? 'primary' : 'default'} variant={values.includes(g) ? 'filled' : 'outlined'} onClick={() => toggle(g)} />
          ))}
        </Box>
      )}
      {scope === 'CLASS' && (
        <Box sx={{ mt: 1.5 }}>
          {!classes.length ? <Typography variant="body2" sx={{ color: t.muted }}>Không có lớp nào bạn được phép gửi.</Typography> : (
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {classes.map((c) => {
                const id = String(c.classId);
                return <Chip key={id} label={c.className} color={values.includes(id) ? 'primary' : 'default'} variant={values.includes(id) ? 'filled' : 'outlined'} onClick={() => toggle(id)} />;
              })}
            </Box>
          )}
        </Box>
      )}
      {scope === 'USER' && (
        <Autocomplete multiple sx={{ mt: 1.5 }} options={userOpts} value={selectedUsers}
          filterOptions={(x) => x} getOptionLabel={(o) => o.name}
          isOptionEqualToValue={(a, b) => String(a.userId) === String(b.userId)}
          onInputChange={(_, v, reason) => { if (reason === 'input') setUserQuery(v); }}
          onChange={(_, list) => {
            setKnown((k) => ({ ...k, ...Object.fromEntries(list.map((o) => [String(o.userId), o])) }));
            set({ audienceValues: list.map((o) => String(o.userId)) });
          }}
          renderOption={(props, o) => (
            <li {...props} key={o.userId}>
              <Box>
                <Typography variant="body2">{o.name} <Typography component="span" variant="caption" sx={{ color: t.muted }}>· {ROLE_SHORT[o.role] || o.role}</Typography></Typography>
                {o.detail && <Typography variant="caption" sx={{ color: t.muted }}>{o.detail}</Typography>}
              </Box>
            </li>
          )}
          renderInput={(params) => <TextField {...params} size="small" label="Tìm theo tên, tên đăng nhập, mã HS" />} />
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
        <Button size="small" startIcon={<GroupsRounded />} disabled={!scope || (scope !== 'ALL' && !values.length)} onClick={runPreview}>
          Xem trước số người nhận
        </Button>
        {preview?.key === previewKey && (preview.error
          ? <Typography variant="body2" color="error">{preview.error}</Typography>
          : <Typography variant="body2">{preview.label}: <b>{preview.count}</b> người nhận</Typography>)}
      </Box>
    </Box>
  );
}
