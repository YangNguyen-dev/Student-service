import { Box, Typography } from '@mui/material';
import { SCHOOL_INFO } from '../constants';
import { FONT_SCRIPT, useTokens } from '../theme/tokens';
import { SchoolCrest, SchoolSketch } from './SchoolArt';

const PANEL_BG = 'linear-gradient(180deg, #1E3A6E 0%, #19315E 55%, #152A52 100%)';

/**
 * Cột thương hiệu cho trang đăng nhập / đăng ký (desktop), đồng bộ với thanh bên:
 * huy hiệu, tên trường, ảnh trường, nội dung giới thiệu (children), phác họa + khẩu hiệu.
 */
export function AuthBrandPanel({ heading, children }) {
  return (
    <Box sx={{
      display: { xs: 'none', md: 'flex' }, flexDirection: 'column', gap: 3,
      position: 'sticky', top: 0, height: '100vh', boxSizing: 'border-box', overflow: 'hidden',
      px: { md: 5, lg: 7 }, pt: 5, color: '#fff', background: PANEL_BG,
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <SchoolCrest size={72} />
        <Box>
          <Typography sx={{ fontWeight: 700, fontSize: '1.3rem', lineHeight: 1.25 }}>{SCHOOL_INFO.name}</Typography>
          <Typography sx={{ fontSize: '0.82rem', color: 'rgba(255,255,255,.72)' }}>{SCHOOL_INFO.motto}</Typography>
        </Box>
      </Box>

      <Box sx={{
        height: { md: 150, lg: 180 }, borderRadius: 4, flexShrink: 0,
        background: `linear-gradient(90deg, rgba(21,42,82,.35), rgba(21,42,82,0) 45%), url(${SCHOOL_INFO.photo}) center / cover`,
        boxShadow: '0 12px 30px rgba(0,0,0,.25)', border: '1px solid rgba(255,255,255,.14)',
      }} />

      <Box sx={{ maxWidth: 460 }}>
        {heading && (
          <Typography variant="h4" component="p" sx={{ color: '#fff', lineHeight: 1.3, mb: 1.5, fontSize: { md: '1.6rem', lg: '1.85rem' } }}>
            {heading}
          </Typography>
        )}
        <Box sx={{ color: 'rgba(255,255,255,.78)', lineHeight: 1.75 }}>{children}</Box>
      </Box>

      <Box sx={{ mt: 'auto', mx: { md: -5, lg: -7 }, position: 'relative', textAlign: 'center', '@media (max-height: 760px)': { display: 'none' } }}>
        <Box sx={{ maxWidth: 420, mx: 'auto' }}><SchoolSketch /></Box>
        <Typography sx={{
          fontFamily: FONT_SCRIPT, fontSize: '1.6rem', color: 'rgba(255,255,255,.9)',
          transform: 'rotate(-4deg)', mt: -1, mb: 2.5,
        }}>
          {SCHOOL_INFO.slogan.join(' ')}
        </Typography>
      </Box>
    </Box>
  );
}

/** Nhận diện trường trên mobile / thanh đầu trang công khai. */
export function SchoolBrand({ size = 40, compact = false }) {
  const t = useTokens();
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
      <Box sx={{
        width: size + 10, height: size + 10, borderRadius: 3, flexShrink: 0, display: 'grid', placeItems: 'center',
        background: PANEL_BG,
      }}>
        <SchoolCrest size={size} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 700, fontSize: '1.08rem', lineHeight: 1.2, color: t.ink }}>{SCHOOL_INFO.name}</Typography>
        {!compact && (
          <Typography noWrap sx={{ fontSize: '0.72rem', color: t.muted, lineHeight: 1.3 }}>{SCHOOL_INFO.motto}</Typography>
        )}
      </Box>
    </Box>
  );
}
