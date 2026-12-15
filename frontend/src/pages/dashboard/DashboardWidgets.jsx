import { Box, Card, Typography, ButtonBase } from '@mui/material';
import { ArrowForwardRounded, ChevronRightRounded } from '@mui/icons-material';
import { useTokens, FONT_SCRIPT } from '../../theme/tokens';
import { SCHOOL_INFO } from '../../constants';

/** Ảnh trường trên banner; thay bằng ảnh thật của trường tại public/images/school-banner.jpg. */
export const SCHOOL_PHOTO = '/images/school-banner.jpg';

/** Banner chào mừng: nền trời xanh, ảnh trường ở giữa, câu khẩu hiệu viết tay bên phải. */
export function HeroBanner({ title = 'Chào mừng bạn trở lại!', subtitle = 'Học tập chăm chỉ - Vững bước tương lai' }) {
  return (
    <Box sx={{
      position: 'relative', overflow: 'hidden', borderRadius: 4, minHeight: { xs: 150, md: 192 },
      display: 'flex', alignItems: 'center', color: '#fff',
      background: 'linear-gradient(90deg, #1A4C93 0%, #2E6CB7 32%, #4E8BCF 52%, #3C76BC 74%, #1E4F8F 100%)',
      boxShadow: '0 10px 28px rgba(28,64,120,.18)',
    }}>
      {/* ảnh trường, mờ dần hai bên để hòa vào nền */}
      <Box component="img" src={SCHOOL_PHOTO} alt="" aria-hidden="true" sx={{
        position: 'absolute', top: 0, height: '100%', left: { xs: '-20%', sm: '22%', md: '30%' },
        width: { xs: '140%', sm: 'auto' }, objectFit: 'cover',
        maskImage: 'linear-gradient(90deg, transparent 0%, #000 22%, #000 80%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 22%, #000 80%, transparent 100%)',
        opacity: { xs: 0.35, sm: 1 },
      }} />
      <Box sx={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(90deg, rgba(16,52,104,.88) 0%, rgba(16,52,104,.45) 34%, rgba(16,52,104,0) 55%, rgba(16,52,104,.1) 70%, rgba(16,52,104,.55) 100%)',
      }} />

      <Box sx={{ position: 'relative', px: { xs: 2.5, md: 4.5 }, py: 3, flex: 1, minWidth: 0 }}>
        <Typography component="h1" sx={{
          fontWeight: 700, fontSize: { xs: '1.6rem', md: '2.45rem' }, lineHeight: 1.15,
          textShadow: '0 2px 10px rgba(0,0,0,.25)',
        }}>
          {title}
        </Typography>
        <Typography sx={{ mt: 1, fontSize: { xs: '0.95rem', md: '1.3rem' }, color: 'rgba(255,255,255,.92)', textShadow: '0 1px 6px rgba(0,0,0,.25)' }}>
          {subtitle}
        </Typography>
        <Box sx={{ mt: 2, width: 96, height: 4, borderRadius: 2, backgroundColor: '#5FA4FF' }} />
      </Box>

      <Box sx={{ position: 'relative', display: { xs: 'none', lg: 'block' }, pr: 5, textAlign: 'center' }}>
        <Typography sx={{
          fontFamily: FONT_SCRIPT, fontWeight: 600, fontSize: '2rem', lineHeight: 1.25,
          transform: 'rotate(-8deg)', textShadow: '0 2px 8px rgba(0,0,0,.3)',
        }}>
          {SCHOOL_INFO.quote[0]}<br />{SCHOOL_INFO.quote[1]}
        </Typography>
        <Box component="svg" viewBox="0 0 150 16" aria-hidden="true" sx={{ width: 150, mt: 0.5, ml: 6, display: 'block' }}>
          <path d="M3 13C40 6 95 3 147 4" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </Box>
      </Box>
    </Box>
  );
}

/** Thẻ truy cập nhanh: biểu tượng tròn + "Xem" + tên chức năng. */
export function QuickActionCard({ icon, verb, title, color, tint, onClick }) {
  const t = useTokens();
  return (
    <Card component={ButtonBase} onClick={onClick} sx={{
      width: '100%', height: '100%', justifyContent: 'flex-start', textAlign: 'left',
      display: 'flex', alignItems: 'center', gap: 2, p: { xs: 1.5, md: 1.75 }, borderRadius: 3,
      '&:hover': { borderColor: color, transform: 'translateY(-2px)' },
    }}>
      <Box sx={{
        width: { xs: 48, md: 66 }, height: { xs: 48, md: 66 }, borderRadius: '50%', flexShrink: 0,
        display: 'grid', placeItems: 'center', color, backgroundColor: t.isDark ? 'rgba(255,255,255,.06)' : tint,
        '& .MuiSvgIcon-root': { fontSize: { xs: 26, md: 34 } },
      }}>{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ color: t.ink, fontSize: { xs: '0.8rem', md: '0.95rem' }, lineHeight: 1.35 }}>{verb}</Typography>
        <Typography sx={{ color: t.ink, fontWeight: 700, fontSize: { xs: '0.86rem', md: '1.02rem' }, lineHeight: 1.35 }}>{title}</Typography>
      </Box>
      <ChevronRightRounded sx={{ color: t.ink, fontSize: 28, display: { xs: 'none', sm: 'block' } }} />
    </Card>
  );
}

/** Khung thẻ có biểu tượng + tiêu đề + liên kết "Xem chi tiết →". */
export function WidgetCard({ icon, iconColor, title, actionLabel, onAction, children, noPadding = false, sx }) {
  const t = useTokens();
  return (
    <Card sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', ...sx }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.5, pt: 2.25, pb: 1.5 }}>
        <Box sx={{ display: 'flex', color: iconColor || t.primary, '& .MuiSvgIcon-root': { fontSize: 26 } }}>{icon}</Box>
        <Typography component="h2" sx={{ flex: 1, color: t.ink, fontWeight: 700, fontSize: '1.12rem' }}>{title}</Typography>
        {actionLabel && (
          <ButtonBase onClick={onAction} sx={{
            color: t.primary, fontWeight: 600, fontSize: '0.84rem', gap: 0.5, borderRadius: 1, px: 0.5,
            '&:hover': { textDecoration: 'underline' },
          }}>
            {actionLabel}<ArrowForwardRounded sx={{ fontSize: 17 }} />
          </ButtonBase>
        )}
      </Box>
      <Box sx={{ flex: 1, ...(noPadding ? {} : { px: 2.5, pb: 2.5 }) }}>{children}</Box>
    </Card>
  );
}
