import { Box, Typography, Card } from '@mui/material';
import { useTokens, TOKENS, CHART_COLORS } from '../theme/tokens';

/**
 * Thành phần giao diện dùng chung cho các trang nội bộ.
 */

/**
 * Dấu hiệu nhận diện: ô vuông navy, mũ tốt nghiệp trắng, tua vàng, gạch đỏ (giống favicon).
 * inverse: nền trắng + mũ navy (dùng trên nền navy).
 */
export function Monogram({ size = 30, inverse = false }) {
  const c = TOKENS.light;
  const box = inverse ? c.paper : c.primary;
  const cap = inverse ? c.primary : c.paper;
  return (
    <Box component="svg" viewBox="0 0 32 32" aria-hidden="true" sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}>
      <rect width="32" height="32" rx="3" fill={box} />
      <path d="M6 11.5 16 7l10 4.5-10 4.5z" fill={cap} />
      <path d="M10 14v5.2c0 1.6 2.7 2.8 6 2.8s6-1.2 6-2.8V14l-6 2.7z" fill={cap} opacity=".85" />
      <rect x="24.6" y="11.6" width="1.2" height="7" fill={CHART_COLORS[3]} />
      <rect x="6" y="25" width="20" height="1.4" fill={c.accent} />
    </Box>
  );
}

/**
 * Tiêu đề trang: dòng mục nhỏ + tiêu đề + mô tả.
 *   <PageHeader overline="Quản trị · Nhân sự" title="Người dùng" subtitle="..." actions={<Button/>} />
 */
export function PageHeader({ overline, title, subtitle, actions, sx }) {
  const t = useTokens();
  return (
    <Box sx={{
      display: 'flex', alignItems: { xs: 'flex-start', sm: 'flex-end' }, justifyContent: 'space-between',
      flexDirection: { xs: 'column', sm: 'row' }, gap: 2,
      pb: 1.5, mb: 2.75, borderBottom: `1px solid ${t.border}`, ...sx,
    }}>
      <Box sx={{ minWidth: 0 }}>
        {overline && (
          <Typography variant="overline" component="div" sx={{
            display: 'inline-flex', alignItems: 'center', px: 1.1, py: 0.35, mb: 0.75,
            color: t.primary, backgroundColor: t.primarySoft, borderRadius: 99,
          }}>
            {overline}
          </Typography>
        )}
        <Typography variant="h4" component="h1" sx={{ color: t.ink, lineHeight: 1.2, fontSize: { xs: '1.45rem', sm: '1.7rem' } }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ color: t.muted, mt: 0.75, maxWidth: 720 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', flexShrink: 0 }}>{actions}</Box>}
    </Box>
  );
}

/**
 * Khối nội dung có tiêu đề và mặt card thống nhất.
 * noPadding: dùng khi bên trong là bảng.
 */
export function Section({ title, subtitle, actions, children, noPadding = false, sx }) {
  const t = useTokens();
  return (
    <Card sx={{ ...sx }}>
      {(title || actions) && (
        <Box sx={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
          px: 2.5, py: 1.75, borderBottom: `1px solid ${t.border}`,
          background: `linear-gradient(100deg, ${t.subtle} 0%, ${t.paper} 70%)`,
        }}>
          <Box sx={{ minWidth: 0 }}>
            {title && <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.02rem' }}>{title}</Typography>}
            {subtitle && <Typography variant="caption" sx={{ color: t.muted }}>{subtitle}</Typography>}
          </Box>
          {actions && <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>{actions}</Box>}
        </Box>
      )}
      <Box sx={{ p: noPadding ? 0 : 2.5 }}>{children}</Box>
    </Card>
  );
}

/**
 * Số liệu: nhãn, con số nổi bật và ghi chú.
 * tone: 'ink' | 'primary' | 'accent' | 'success' | 'warning' | 'error'
 */
export function Stat({ label, value, note, tone = 'ink', sx }) {
  const t = useTokens();
  const color = t[tone] || t.ink;
  return (
    <Card sx={{
      p: 2.25, height: '100%', position: 'relative', overflow: 'hidden',
      background: `linear-gradient(130deg, ${t.paper} 45%, ${t.primarySoft} 150%)`,
      '&::before': {
        content: '""', position: 'absolute', top: 0, left: 0, width: 4, height: '100%',
        backgroundColor: color, opacity: 0.75,
      },
      ...sx,
    }}>
      <Typography variant="subtitle2" component="div" sx={{ color: t.muted, lineHeight: 1.4, fontSize: '0.82rem' }}>
        {label}
      </Typography>
      <Typography className="tabular" sx={{
        fontWeight: 700, fontSize: '2rem', lineHeight: 1.15, color, mt: 0.65,
      }}>
        {value}
      </Typography>
      {note && <Typography variant="caption" sx={{ color: t.faint, display: 'block', mt: 0.5 }}>{note}</Typography>}
    </Card>
  );
}

/** Trạng thái rỗng: một dòng chữ trung tính, không minh hoạ. */
export function EmptyState({ title = 'Chưa có dữ liệu', hint, sx }) {
  const t = useTokens();
  return (
    <Box sx={{ py: 6, px: 2, textAlign: 'center', ...sx }}>
      <Typography variant="body1" sx={{ color: t.muted, fontWeight: 500 }}>{title}</Typography>
      {hint && <Typography variant="body2" sx={{ color: t.faint, mt: 0.5 }}>{hint}</Typography>}
    </Box>
  );
}

/**
 * Nhãn trạng thái dạng chữ có viền mảnh (thay Chip màu đặc).
 * tone: 'primary' | 'accent' | 'success' | 'warning' | 'error' | 'info' | 'muted'
 */
export function Tag({ children, tone = 'muted', sx }) {
  const t = useTokens();
  const color = tone === 'muted' ? t.muted : (t[tone] || t.muted);
  const bg = tone === 'muted' ? t.subtle : (t[`${tone}Soft`] || t.subtle);
  return (
    <Box component="span" sx={{
      display: 'inline-flex', alignItems: 'center', px: 0.9, py: 0.15,
      fontSize: '0.72rem', fontWeight: 600, lineHeight: 1.6, whiteSpace: 'nowrap',
      color, backgroundColor: bg, border: `1px solid ${color}33`, borderRadius: 99, ...sx,
    }}>
      {children}
    </Box>
  );
}
