/** Tính toán dùng cho phần "Tổng quan" của giáo viên (lớp chủ nhiệm, lớp giảng dạy, học sinh). */

export const RANKS = [
  { key: 'GIOI', label: 'Giỏi', min: 8, color: '#1E9E63', tone: 'success' },
  { key: 'KHA', label: 'Khá', min: 6.5, color: '#3B76E1', tone: 'primary' },
  { key: 'TB', label: 'Trung bình', min: 5, color: '#E08A1E', tone: 'warning' },
  { key: 'YEU', label: 'Yếu', min: 0, color: '#D93D42', tone: 'error' },
];

export const CONDUCT = {
  TOT: { label: 'Tốt', tone: 'success', color: '#1E9E63' },
  KHA: { label: 'Khá', tone: 'primary', color: '#3B76E1' },
  TB: { label: 'Trung bình', tone: 'warning', color: '#E08A1E' },
  YEU: { label: 'Yếu', tone: 'error', color: '#D93D42' },
};

/** Xếp loại theo điểm trung bình (null nếu chưa có điểm). */
export const rankOf = (avg) => (avg == null ? null : RANKS.find((r) => avg >= r.min));

/** Trung bình các giá trị số (bỏ qua null); null nếu không có giá trị nào. */
export function mean(values) {
  const v = values.filter((x) => x != null && !Number.isNaN(Number(x))).map(Number);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export const fmt1 = (v) => (v == null ? '—' : Number(v).toFixed(1));
export const pct = (part, total) => (total ? Math.round((part / total) * 100) : null);

/** Phân bố xếp loại cho BarList (kèm dòng "Chưa có điểm" nếu có). */
export function rankDistribution(averages) {
  const items = RANKS.map((r) => ({
    label: r.label, color: r.color,
    value: averages.filter((a) => a != null && rankOf(a)?.key === r.key).length,
  }));
  const missing = averages.filter((a) => a == null).length;
  if (missing) items.push({ label: 'Chưa có điểm', color: '#9AA6B8', value: missing });
  return items;
}

/** Phân bố hạnh kiểm cho BarList. ratings: mảng mã TOT/KHA/TB/YEU hoặc null. */
export function conductDistribution(ratings) {
  const items = Object.entries(CONDUCT).map(([k, c]) => ({
    label: c.label, color: c.color, value: ratings.filter((r) => r === k).length,
  }));
  const missing = ratings.filter((r) => !r).length;
  if (missing) items.push({ label: 'Chưa đánh giá', color: '#9AA6B8', value: missing });
  return items;
}
