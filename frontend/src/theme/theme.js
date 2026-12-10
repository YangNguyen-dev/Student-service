import { createTheme } from '@mui/material/styles';
import { TOKENS, FONT_SERIF, FONT_SANS } from './tokens';

/**
 * Theme "tối giản học thuật":
 * - Không gradient, không bóng đổ: phân tách bằng đường kẻ mảnh.
 * - Bo góc nhỏ (4px), tiêu đề dùng chữ có chân (serif), nội dung dùng Be Vietnam Pro.
 */
const RADIUS = 4;

function buildPalette(mode) {
  const t = TOKENS[mode];
  return {
    mode,
    primary: { main: t.primary, dark: t.primaryHover, contrastText: mode === 'dark' ? '#12161C' : '#FFFFFF' },
    secondary: { main: t.accent, contrastText: mode === 'dark' ? '#12161C' : '#FFFFFF' },
    error: { main: t.error },
    warning: { main: t.warning },
    success: { main: t.success },
    info: { main: t.info },
    background: { default: t.bg, paper: t.paper },
    text: { primary: t.ink, secondary: t.muted, disabled: t.faint },
    divider: t.border,
    action: {
      hover: mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(20,40,75,0.04)',
      selected: t.primarySoft,
    },
  };
}

function buildComponents(mode) {
  const t = TOKENS[mode];
  return {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: t.bg, color: t.ink },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: RADIUS },
        outlined: { borderColor: t.border },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: t.paper,
          border: `1px solid ${t.border}`,
          borderRadius: RADIUS,
          boxShadow: 'none',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: 20, '&:last-child': { paddingBottom: 20 } } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: RADIUS,
          padding: '7px 16px',
          fontSize: '0.875rem',
          fontWeight: 600,
          textTransform: 'none',
          boxShadow: 'none',
          '&:hover': { boxShadow: 'none' },
        },
        sizeSmall: { padding: '4px 10px', fontSize: '0.8125rem' },
        sizeLarge: { padding: '10px 22px', fontSize: '0.95rem' },
        outlined: { borderColor: t.border, '&:hover': { borderColor: t.primary, backgroundColor: 'transparent' } },
        outlinedPrimary: { color: t.primary },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: RADIUS } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: RADIUS,
          backgroundColor: t.paper,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: t.border },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: t.muted },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: t.primary, borderWidth: 1.5 },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { '&.Mui-focused': { color: t.primary } } },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 3, fontWeight: 600, fontSize: '0.75rem', height: 24 },
        sizeSmall: { height: 22, fontSize: '0.7rem' },
        outlined: { borderColor: t.border },
      },
    },
    MuiTableContainer: {
      styleOverrides: { root: { borderRadius: RADIUS } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: t.border, padding: '10px 14px', fontSize: '0.875rem' },
        head: {
          color: t.muted,
          fontWeight: 600,
          fontSize: '0.72rem',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          backgroundColor: t.subtle,
          borderBottom: `1px solid ${t.border}`,
          whiteSpace: 'nowrap',
        },
        sizeSmall: { padding: '7px 12px' },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&.MuiTableRow-hover:hover': {
            backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#FAFAF8',
          },
          '&:last-child td': { borderBottom: 0 },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: { root: { color: t.muted, borderTop: `1px solid ${t.border}` } },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: RADIUS, border: `1px solid ${t.border}`, boxShadow: '0 12px 40px rgba(16,24,40,0.18)' },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { fontFamily: FONT_SERIF, fontWeight: 600, fontSize: '1.2rem', borderBottom: `1px solid ${t.border}`, padding: '16px 24px' },
      },
    },
    MuiDialogContent: {
      styleOverrides: { root: { paddingTop: '20px !important' } },
    },
    MuiDialogActions: {
      styleOverrides: { root: { borderTop: `1px solid ${t.border}`, padding: '12px 24px' } },
    },
    MuiMenu: {
      styleOverrides: {
        paper: { border: `1px solid ${t.border}`, boxShadow: '0 6px 20px rgba(16,24,40,0.10)', borderRadius: RADIUS },
      },
    },
    MuiPopover: {
      styleOverrides: { paper: { borderRadius: RADIUS } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: RADIUS, border: '1px solid currentColor', borderColor: 'transparent' } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: mode === 'dark' ? '#2E3541' : t.ink, borderRadius: 3, fontSize: '0.75rem', fontWeight: 500 },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40, borderBottom: `1px solid ${t.border}` },
        indicator: { height: 2, backgroundColor: t.primary },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { minHeight: 40, textTransform: 'none', fontWeight: 600, fontSize: '0.875rem', color: t.muted, '&.Mui-selected': { color: t.primary } },
      },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 2, backgroundColor: t.subtle } },
    },
    MuiAvatar: {
      styleOverrides: { root: { fontFamily: FONT_SERIF, fontWeight: 600 } },
    },
    MuiSnackbarContent: {
      styleOverrides: { root: { borderRadius: RADIUS } },
    },
  };
}

export function getTheme(mode) {
  const m = mode === 'dark' ? 'dark' : 'light';
  return createTheme({
    palette: buildPalette(m),
    shape: { borderRadius: RADIUS },
    typography: {
      fontFamily: FONT_SANS,
      fontSize: 14,
      h1: { fontFamily: FONT_SERIF, fontWeight: 600, letterSpacing: '-0.01em' },
      h2: { fontFamily: FONT_SERIF, fontWeight: 600, letterSpacing: '-0.01em' },
      h3: { fontFamily: FONT_SERIF, fontWeight: 600 },
      h4: { fontFamily: FONT_SERIF, fontWeight: 600, fontSize: '1.75rem' },
      h5: { fontFamily: FONT_SERIF, fontWeight: 600, fontSize: '1.35rem' },
      h6: { fontFamily: FONT_SERIF, fontWeight: 600, fontSize: '1.1rem' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      overline: { fontWeight: 600, letterSpacing: '0.1em', fontSize: '0.7rem', lineHeight: 1.6 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: buildComponents(m),
  });
}

export default getTheme('light');
