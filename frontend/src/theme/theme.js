import { createTheme } from '@mui/material/styles';
import { TOKENS, FONT_SANS } from './tokens';

const RADIUS = 12;
/** Bo góc thẻ nội dung (theo mẫu giao diện: thẻ trắng bo tròn lớn, bóng mềm). */
const CARD_RADIUS = 16;

function buildPalette(mode) {
  const t = TOKENS[mode];
  return {
    mode,
    primary: { main: t.primary, dark: t.primaryHover, contrastText: mode === 'dark' ? '#111A2B' : '#FFFFFF' },
    secondary: { main: t.accent, contrastText: mode === 'dark' ? '#111A2B' : '#FFFFFF' },
    error: { main: t.error },
    warning: { main: t.warning },
    success: { main: t.success },
    info: { main: t.info },
    background: { default: t.bg, paper: t.paper },
    text: { primary: t.ink, secondary: t.muted, disabled: t.faint },
    divider: t.border,
    action: {
      hover: mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(40,93,168,0.045)',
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
          borderRadius: CARD_RADIUS,
          boxShadow: mode === 'dark' ? '0 8px 24px rgba(0,0,0,.18)' : '0 6px 22px rgba(34,66,111,.07)',
          transition: 'border-color .18s ease, box-shadow .18s ease, transform .18s ease',
          '&:hover': {
            borderColor: mode === 'dark' ? '#3A4D6B' : '#D2DEEF',
            boxShadow: mode === 'dark' ? '0 10px 28px rgba(0,0,0,.24)' : '0 12px 30px rgba(34,66,111,.095)',
          },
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
          padding: '8px 16px',
          fontSize: '0.875rem',
          fontWeight: 600,
          textTransform: 'none',
          boxShadow: 'none',
          transition: 'background-color .18s ease, color .18s ease, box-shadow .18s ease, transform .18s ease',
          '&:hover': { boxShadow: 'none', transform: 'translateY(-1px)' },
        },
        sizeSmall: { padding: '4px 10px', fontSize: '0.8125rem' },
        sizeLarge: { padding: '10px 22px', fontSize: '0.95rem' },
        outlined: { borderColor: t.border, '&:hover': { borderColor: t.primary, backgroundColor: 'transparent' } },
        outlinedPrimary: { color: t.primary },
        containedPrimary: {
          boxShadow: mode === 'dark' ? '0 5px 14px rgba(0,0,0,.2)' : '0 5px 14px rgba(40,93,168,.2)',
          '&:hover': { boxShadow: mode === 'dark' ? '0 7px 18px rgba(0,0,0,.26)' : '0 7px 18px rgba(40,93,168,.26)' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: RADIUS } },
    },
    MuiListItemButton: {
      styleOverrides: { root: { borderRadius: 8 } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: RADIUS,
          backgroundColor: t.paper,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: t.border },
          transition: 'box-shadow .18s ease, background-color .18s ease',
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: t.primary },
          '&.Mui-focused': { boxShadow: mode === 'dark' ? '0 0 0 3px rgba(157,186,231,.12)' : '0 0 0 3px rgba(40,93,168,.1)' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: t.primary, borderWidth: 1.5 },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { '&.Mui-focused': { color: t.primary } } },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 8, fontWeight: 600, fontSize: '0.75rem', height: 26 },
        sizeSmall: { height: 22, fontSize: '0.7rem' },
        outlined: { borderColor: t.border },
      },
    },
    MuiTableContainer: {
      styleOverrides: { root: { borderRadius: CARD_RADIUS } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: t.border, padding: '10px 14px', fontSize: '0.875rem' },
        head: {
          color: t.ink,
          fontWeight: 700,
          fontSize: '0.85rem',
          letterSpacing: 0,
          textTransform: 'none',
          backgroundColor: mode === 'dark' ? t.subtle : '#F5F8FD',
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
            backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.035)' : '#F6F9FE',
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
        root: { fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.15rem', borderBottom: `1px solid ${t.border}`, padding: '18px 24px' },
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
        paper: { border: `1px solid ${t.border}`, boxShadow: mode === 'dark' ? '0 12px 30px rgba(0,0,0,.28)' : '0 12px 30px rgba(25,43,74,.12)', borderRadius: RADIUS },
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
        tooltip: { backgroundColor: mode === 'dark' ? '#2E405C' : t.ink, borderRadius: 8, fontSize: '0.75rem', fontWeight: 500 },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 40, borderBottom: `1px solid ${t.border}` },
        indicator: { height: 3, borderRadius: 3, backgroundColor: t.primary },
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
      styleOverrides: { root: { fontFamily: FONT_SANS, fontWeight: 700 } },
    },
    MuiSnackbarContent: {
      styleOverrides: { root: { borderRadius: RADIUS } },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          border: `1px solid ${t.border}`,
          borderRadius: `${RADIUS}px !important`,
          boxShadow: 'none',
          backgroundColor: t.paper,
          '&::before': { display: 'none' },
          '&:not(:last-child)': { marginBottom: 8 },
        },
      },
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
      h1: { fontFamily: FONT_SANS, fontWeight: 700, letterSpacing: '-0.025em' },
      h2: { fontFamily: FONT_SANS, fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontFamily: FONT_SANS, fontWeight: 700, letterSpacing: '-0.015em' },
      h4: { fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.75rem', letterSpacing: '-0.015em' },
      h5: { fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.35rem' },
      h6: { fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.1rem' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      overline: { fontWeight: 600, letterSpacing: '0.1em', fontSize: '0.7rem', lineHeight: 1.6 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: buildComponents(m),
  });
}

export default getTheme('light');
