import { Avatar, Box, ButtonBase, Typography } from '@mui/material';
import { ChevronRightRounded } from '@mui/icons-material';
import { Section, Tag } from '../../components/ui';
import { useTokens } from '../../theme/tokens';

const initialOf = (name) => (name || '?').trim().split(/\s+/).pop()?.charAt(0)?.toUpperCase() || '?';

/**
 * Danh sách học sinh rút gọn trong thẻ tổng quan (VD: tiêu biểu, cần quan tâm).
 * items: [{ id, name, code, value, tone, note }] · onOpen(id): mở trang chi tiết học sinh.
 */
export function StudentShortList({ title, icon, iconColor, items, onOpen, emptyText = 'Không có học sinh', sx }) {
  const t = useTokens();
  return (
    <Section title={title} icon={icon} iconColor={iconColor} noPadding sx={{ height: '100%', ...sx }}>
      {items.length === 0 ? (
        <Typography variant="body2" sx={{ color: t.faint, px: 2.5, pb: 2.5 }}>{emptyText}</Typography>
      ) : (
        <Box sx={{ pb: 1 }}>
          {items.map((s, i) => (
            <ButtonBase key={s.id} onClick={() => onOpen?.(s.id)} sx={{
              width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 1.1, textAlign: 'left',
              borderTop: i ? `1px solid ${t.border}` : 'none', '&:hover': { backgroundColor: t.subtle },
            }}>
              <Avatar sx={{ width: 34, height: 34, fontSize: 15, bgcolor: t.primarySoft, color: t.primary }}>{initialOf(s.name)}</Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" noWrap sx={{ color: t.ink, fontWeight: 600 }}>{s.name}</Typography>
                <Typography variant="caption" noWrap sx={{ color: t.muted, display: 'block' }}>
                  {[s.code, s.note].filter(Boolean).join(' · ')}
                </Typography>
              </Box>
              {s.value != null && <Tag tone={s.tone || 'primary'}>{s.value}</Tag>}
              <ChevronRightRounded sx={{ color: t.faint, fontSize: 20 }} />
            </ButtonBase>
          ))}
        </Box>
      )}
    </Section>
  );
}
