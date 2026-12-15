/**
 * Design tokens — giao diện học vụ sáng, xanh navy và xanh lam.
 *
 * Trong component: const t = useTokens();  →  t.primary, t.border, ...
 * Ngoài component (hằng số, chart):  TOKENS.light / TOKENS.dark, CHART_COLORS
 */
import { useTheme } from '@mui/material/styles';

/** Chữ viết tay cho khẩu hiệu, trích dẫn. */
export const FONT_SCRIPT = '"Dancing Script", "Segoe Script", cursive';

export const FONT_SANS = '"Be Vietnam Pro", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export const TOKENS = {
  light: {
    bg: '#F3F6FC',
    paper: '#FFFFFF',
    subtle: '#F2F5FB',
    ink: '#192B4A',
    muted: '#64748B',
    faint: '#8B98AA',
    border: '#E0E7F1',
    rule: '#1D3D70',
    primary: '#285DA8',
    primaryHover: '#1F4D91',
    primarySoft: '#EAF1FC',
    accent: '#8055C8',
    accentSoft: '#F2EDFC',
    success: '#198F67',
    successSoft: '#E8F6F0',
    warning: '#AF710C',
    warningSoft: '#FFF5E4',
    error: '#C84A4A',
    errorSoft: '#FCEEEE',
    info: '#3577C8',
    infoSoft: '#EAF2FC',
  },
  dark: {
    bg: '#111A2B',
    paper: '#19253A',
    subtle: '#202E45',
    ink: '#E9F0FB',
    muted: '#B0BED2',
    faint: '#8292AA',
    border: '#2C3B54',
    rule: '#9DBAE7',
    primary: '#9DBAE7',
    primaryHover: '#B7CBEA',
    primarySoft: '#263852',
    accent: '#C3A4F2',
    accentSoft: '#352D4B',
    success: '#73CBA7',
    successSoft: '#203D38',
    warning: '#E3B864',
    warningSoft: '#423822',
    error: '#F28B8B',
    errorSoft: '#472C36',
    info: '#83B9F2',
    infoSoft: '#263A55',
  },
};

/** Màu biểu đồ dịu, đồng bộ với bảng màu của dashboard. */
export const CHART_COLORS = ['#3478E5', '#27A77A', '#8B59D1', '#E69A43', '#E16672', '#58A9C7'];
export const CHART_COLORS_DARK = ['#78A9F6', '#62C7A1', '#B593EA', '#F0BA72', '#ED8990', '#7CC6DD'];

/** Hook lấy token theo chế độ sáng/tối hiện tại. */
export function useTokens() {
  const theme = useTheme();
  const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
  return { ...TOKENS[mode], mode, isDark: mode === 'dark', chart: mode === 'dark' ? CHART_COLORS_DARK : CHART_COLORS };
}

/** Màu điểm thang 10. */
export function gradeColor(score, t) {
  if (score === null || score === undefined || score === '' || Number.isNaN(Number(score))) return t.faint;
  const s = Number(score);
  if (s >= 8) return t.success;
  if (s >= 6.5) return t.primary;
  if (s >= 5) return t.warning;
  return t.accent;
}
