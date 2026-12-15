import { Box, Typography, Card } from '@mui/material';
import { useTokens, TOKENS, CHART_COLORS } from '../theme/tokens';
import { SCHOOL_INFO } from '../constants';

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
 * Tiêu đề trang theo mẫu giao diện: thẻ trắng bo tròn, ảnh trường mờ ở góc phải,
 * biểu tượng màu + dòng mục nhỏ + tiêu đề + gạch nhấn + mô tả.
 *   <PageHeader icon={<GroupsRounded />} overline="Quản trị · Nhân sự" title="Người dùng" subtitle="..." actions={<Button/>} />
 */
export function PageHeader({ overline, title, subtitle, actions, icon, sx }) {
  const t = useTokens();
  return (
    <Card sx={{
      position: 'relative', overflow: 'hidden', mb: 2.75, px: { xs: 2, sm: 3 }, py: { xs: 2, sm: 2.5 },
      display: 'flex', alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between',
      flexDirection: { xs: 'column', md: 'row' }, gap: 2,
      '&:hover': { transform: 'none' },
      ...sx,
    }}>
      {/* ảnh trường mờ dần sang trái */}
      <Box aria-hidden="true" sx={{
        position: 'absolute', top: 0, right: 0, bottom: 0, width: { xs: '60%', md: '42%' }, pointerEvents: 'none',
        background: `url(${SCHOOL_INFO.photo}) center 40% / cover`,
        opacity: t.isDark ? 0.14 : 0.2,
        maskImage: 'linear-gradient(90deg, transparent 0%, #000 70%)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 70%)',
      }} />
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
        {icon && (
          <Box sx={{
            width: 56, height: 56, borderRadius: 3.5, flexShrink: 0, display: { xs: 'none', sm: 'grid' }, placeItems: 'center',
            color: t.primary, backgroundColor: t.primarySoft, '& .MuiSvgIcon-root': { fontSize: 30 },
          }}>{icon}</Box>
        )}
        <Box sx={{ minWidth: 0 }}>
          {overline && (
            <Typography variant="overline" component="div" sx={{
              display: 'inline-flex', alignItems: 'center', px: 1.1, py: 0.35, mb: 0.75,
              color: t.primary, backgroundColor: t.primarySoft, borderRadius: 99,
            }}>
              {overline}
            </Typography>
          )}
          <Typography variant="h4" component="h1" sx={{ color: t.ink, lineHeight: 1.2, fontSize: { xs: '1.45rem', sm: '1.75rem' } }}>
            {title}
          </Typography>
          <Box sx={{ mt: 1, width: 56, height: 4, borderRadius: 2, backgroundColor: '#5FA4FF' }} />
          {subtitle && (
            <Typography variant="body2" sx={{ color: t.muted, mt: 1, maxWidth: 760 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
      {actions && <Box sx={{ position: 'relative', display: 'flex', gap: 1, flexWrap: 'wrap', flexShrink: 0, alignItems: 'center' }}>{actions}</Box>}
    </Card>
  );
}

/**
 * Khối nội dung (thẻ) theo mẫu: biểu tượng màu + tiêu đề đậm, nút/liên kết bên phải.
 * noPadding: dùng khi bên trong là bảng.
 */
export function Section({ title, subtitle, actions, icon, iconColor, children, noPadding = false, sx }) {
  const t = useTokens();
  return (
    <Card sx={{ '&:hover': { transform: 'none' }, ...sx }}>
      {(title || actions) && (
        <Box sx={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap',
          px: 2.5, pt: 2.25, pb: noPadding ? 1.75 : 1.25,
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            {icon && <Box sx={{ display: 'flex', color: iconColor || t.primary, '& .MuiSvgIcon-root': { fontSize: 26 } }}>{icon}</Box>}
            <Box sx={{ minWidth: 0 }}>
              {title && <Typography variant="h6" component="h2" sx={{ color: t.ink, fontSize: '1.08rem', fontWeight: 700 }}>{title}</Typography>}
              {subtitle && <Typography variant="caption" sx={{ color: t.muted, display: 'block' }}>{subtitle}</Typography>}
            </Box>
          </Box>
          {actions && <Box sx={{ display: 'flex', gap: 1, flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</Box>}
        </Box>
      )}
      <Box sx={{ p: noPadding ? 0 : 2.5, pt: noPadding || !(title || actions) ? undefined : 0.5 }}>{children}</Box>
    </Card>
  );
}

const STAT_TINTS = {
  ink: ['#3B6FE0', '#E7EFFF'], primary: ['#3B6FE0', '#E7EFFF'], info: ['#2B87D1', '#E3F2FD'],
  accent: ['#8B4FD8', '#F1E9FF'], success: ['#1E9E63', '#E3F6EC'], warning: ['#E08A1E', '#FFF0E1'], error: ['#D93D42', '#FDE9EA'],
};

/**
 * Số liệu theo mẫu: biểu tượng trong vòng tròn màu nhạt + nhãn + con số + ghi chú.
 * tone: 'ink' | 'primary' | 'info' | 'accent' | 'success' | 'warning' | 'error'
 */
export function Stat({ label, value, note, tone = 'ink', icon, sx }) {
  const t = useTokens();
  const color = tone === 'ink' ? t.ink : (t[tone] || t.ink);
  const [iconColor, tint] = STAT_TINTS[tone] || STAT_TINTS.primary;
  return (
    <Card sx={{ p: 2.25, height: '100%', display: 'flex', alignItems: 'center', gap: 1.75, ...sx }}>
      {icon && (
        <Box sx={{
          width: 54, height: 54, borderRadius: '50%', flexShrink: 0, display: 'grid', placeItems: 'center',
          color: iconColor, backgroundColor: t.isDark ? 'rgba(255,255,255,.06)' : tint, '& .MuiSvgIcon-root': { fontSize: 28 },
        }}>{icon}</Box>
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle2" component="div" sx={{ color: t.muted, lineHeight: 1.4, fontSize: '0.84rem' }}>
          {label}
        </Typography>
        <Typography className="tabular" sx={{
          fontWeight: 700, fontSize: icon ? '1.65rem' : '2rem', lineHeight: 1.15, color, mt: 0.4,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {value}
        </Typography>
        {note && <Typography variant="caption" sx={{ color: t.faint, display: 'block', mt: 0.4 }}>{note}</Typography>}
      </Box>
    </Card>
  );
}

/**
 * Biểu đồ thanh ngang đơn giản cho phần tổng quan.
 * items: [{ label, value, color?, display? }] · max: giá trị ứng với thanh đầy (mặc định = lớn nhất).
 */
export function BarList({ items, max, emptyText = 'Chưa có dữ liệu' }) {
  const t = useTokens();
  if (!items?.length) return <EmptyState title={emptyText} sx={{ py: 3 }} />;
  const top = max ?? Math.max(1, ...items.map((i) => Number(i.value) || 0));
  return (
    <Box sx={{ display: 'grid', gap: 1.25 }}>
      {items.map((it) => {
        const pct = Math.max(0, Math.min(100, ((Number(it.value) || 0) / top) * 100));
        return (
          <Box key={it.label}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mb: 0.5 }}>
              <Typography variant="body2" noWrap sx={{ color: t.ink, minWidth: 0 }}>{it.label}</Typography>
              <Typography variant="body2" className="tabular" sx={{ color: t.ink, fontWeight: 700, flexShrink: 0 }}>
                {it.display ?? it.value}
              </Typography>
            </Box>
            <Box sx={{ height: 8, borderRadius: 4, backgroundColor: t.isDark ? t.subtle : '#EDF2FA', overflow: 'hidden' }}>
              <Box sx={{ width: `${pct}%`, height: '100%', borderRadius: 4, backgroundColor: it.color || '#3B76E1', transition: 'width .4s ease' }} />
            </Box>
          </Box>
        );
      })}
    </Box>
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
