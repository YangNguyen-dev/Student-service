/**
 * Design tokens — phong cách "tối giản học thuật".
 * Navy làm màu chủ đạo, đỏ sẫm (mực chấm bài) làm điểm nhấn,
 * nền trắng/giấy, đường kẻ mảnh thay cho bóng đổ và gradient.
 *
 * Trong component: const t = useTokens();  →  t.primary, t.border, ...
 * Ngoài component (hằng số, chart):  TOKENS.light / TOKENS.dark, CHART_COLORS
 */
import { useTheme } from '@mui/material/styles';

export const FONT_SERIF = '"Source Serif 4", "Noto Serif", Georgia, "Times New Roman", serif';
export const FONT_SANS = '"Be Vietnam Pro", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export const TOKENS = {
  light: {
    bg: '#F6F6F3',          // nền trang (giấy ngà rất nhạt)
    paper: '#FFFFFF',       // card, bảng, dialog
    subtle: '#F1F2F4',      // nền phụ: header bảng, ô nhập, hover
    ink: '#1B2430',         // chữ chính
    muted: '#5B6573',       // chữ phụ
    faint: '#8A93A0',       // chú thích, placeholder
    border: '#D9DEE5',      // đường kẻ
    rule: '#14284B',        // đường kẻ đậm (dưới tiêu đề)
    primary: '#14284B',     // navy
    primaryHover: '#0E1D38',
    primarySoft: '#E8EDF5', // nền nhạt của primary (chip, selected)
    accent: '#8C1D2F',      // đỏ sẫm — mực chấm bài
    accentSoft: '#F6E9EB',
    success: '#2F6B4F',
    successSoft: '#E7F1EC',
    warning: '#8A5A00',
    warningSoft: '#FBF1DE',
    error: '#B42318',
    errorSoft: '#FCEBE9',
    info: '#1F5F8B',
    infoSoft: '#E6F0F7',
  },
  dark: {
    bg: '#12161C',
    paper: '#1A1F27',
    subtle: '#222833',
    ink: '#E6E8EB',
    muted: '#A3ABB7',
    faint: '#79828F',
    border: '#2E3541',
    rule: '#9DB4DA',
    primary: '#9DB4DA',
    primaryHover: '#B6C8E5',
    primarySoft: '#1F2A3D',
    accent: '#E0909B',
    accentSoft: '#3A2228',
    success: '#7CC3A0',
    successSoft: '#1D3029',
    warning: '#E3B341',
    warningSoft: '#3A2F17',
    error: '#F2877E',
    errorSoft: '#3D2220',
    info: '#8CC2E8',
    infoSoft: '#1B2E3D',
  },
};

/** Màu cho biểu đồ (Recharts) — dịu, phân biệt rõ, không neon. */
export const CHART_COLORS = ['#14284B', '#4F7CAC', '#8C1D2F', '#B08D57', '#5B8C6E', '#7A7F8C'];
export const CHART_COLORS_DARK = ['#9DB4DA', '#6F9CCB', '#E0909B', '#D2B47F', '#86BB98', '#A3ABB7'];

/** Hook lấy token theo chế độ sáng/tối hiện tại. */
export function useTokens() {
  const theme = useTheme();
  const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
  return { ...TOKENS[mode], mode, isDark: mode === 'dark', chart: mode === 'dark' ? CHART_COLORS_DARK : CHART_COLORS };
}

/** Màu theo điểm thang 10 — giống cách giáo viên chấm: dưới 5 là mực đỏ. */
export function gradeColor(score, t) {
  if (score === null || score === undefined || score === '' || Number.isNaN(Number(score))) return t.faint;
  const s = Number(score);
  if (s >= 8) return t.success;
  if (s >= 6.5) return t.primary;
  if (s >= 5) return t.warning;
  return t.accent;
}
