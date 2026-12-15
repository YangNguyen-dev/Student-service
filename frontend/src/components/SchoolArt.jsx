import { Box } from '@mui/material';

/** Hình minh họa của trường, vẽ bằng SVG (sắc nét ở mọi kích thước, không cần tệp ảnh). */

const GOLD = '#E3B34C';
const GOLD_DARK = '#B9862A';

/** Lá nguyệt quế dọc một cung tròn tâm (60, 56). side = -1 (trái) | 1 (phải). */
function laurel(side) {
  const leaves = [];
  for (let i = 0; i < 8; i += 1) {
    // từ dưới (gần 90°) vòng lên trên hai bên
    const deg = side < 0 ? 104 + i * 15 : 76 - i * 15;
    const rad = (deg * Math.PI) / 180;
    const x = 60 + 40 * Math.cos(rad);
    const y = 56 + 40 * Math.sin(rad);
    const rot = deg + (side < 0 ? 62 : 118);
    leaves.push(
      <ellipse key={`${side}-${i}`} cx={x} cy={y} rx="7.2" ry="2.9" fill={i % 2 ? GOLD : GOLD_DARK}
        transform={`rotate(${rot} ${x} ${y})`} />,
    );
  }
  return leaves;
}

/** Huy hiệu trường: sách mở giữa vòng nguyệt quế, ngôi sao phía trên. */
export function SchoolCrest({ size = 88 }) {
  return (
    <Box component="svg" viewBox="0 0 120 108" aria-hidden="true"
      sx={{ width: size, height: size * 0.9, display: 'block', flexShrink: 0 }}>
      {/* cành nguyệt quế */}
      <path d="M33 92 A40 40 0 0 1 24 38" fill="none" stroke={GOLD_DARK} strokeWidth="1.6" />
      <path d="M87 92 A40 40 0 0 0 96 38" fill="none" stroke={GOLD_DARK} strokeWidth="1.6" />
      {laurel(-1)}
      {laurel(1)}
      {/* ngôi sao */}
      <path d="M60 6l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L60 21.8l-6.4 3.6 1.5-7.1-5.4-4.9 7.2-.8z" fill={GOLD} />
      {/* bìa sách */}
      <path d="M60 78c-10-6-21-6.5-31-3.5V44c10-3 21-2.5 31 3.5 10-6 21-6.5 31-3.5v30.5c-10-3-21-2.5-31 3.5z"
        fill="#24427A" stroke={GOLD} strokeWidth="1.8" strokeLinejoin="round" />
      {/* trang sách */}
      <path d="M60 74c-9-5.2-18.5-5.8-27-3.5V46.6c8.5-2.3 18-1.7 27 3.5z" fill="#fff" />
      <path d="M60 74c9-5.2 18.5-5.8 27-3.5V46.6c-8.5-2.3-18-1.7-27 3.5z" fill="#F3F6FB" />
      <path d="M60 50v24" stroke="#24427A" strokeWidth="1.4" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} stroke="#9DB3D8" strokeWidth="1.1" strokeLinecap="round">
          <path d={`M38 ${53 + i * 4.6}c6-1.3 11.5-.9 17 1.4`} fill="none" />
          <path d={`M82 ${53 + i * 4.6}c-6-1.3-11.5-.9-17 1.4`} fill="none" />
        </g>
      ))}
      {/* ruy băng */}
      <path d="M44 96c10 5 22 5 32 0" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />
    </Box>
  );
}

/** Phác họa nét mảnh tòa nhà trường, dùng ở chân thanh bên. */
export function SchoolSketch({ width = '100%' }) {
  const s = 'rgba(255,255,255,.38)';
  const windows = (x0, y0, cols, rows) => {
    const out = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        out.push(<rect key={`${x0}-${r}-${c}`} x={x0 + c * 11} y={y0 + r * 13} width="6" height="8" rx="1" />);
      }
    }
    return out;
  };
  return (
    <Box component="svg" viewBox="0 0 200 112" aria-hidden="true" sx={{ width, display: 'block' }}>
      <g fill="none" stroke={s} strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
        {/* cây hai bên */}
        <path d="M14 98V80M10 86l4-4 4 4M7 80c-4-9 2-17 7-17s11 8 7 17z" />
        <path d="M186 98V78M182 84l4-4 4 4M179 78c-4-10 2-18 7-18s11 8 7 18z" />
        {/* cánh trái, cánh phải */}
        <path d="M26 98V56h42v42M132 98V56h42v42" />
        <path d="M24 56l23-8 21 8M132 56l21-8 23 8" />
        {windows(31, 62, 3, 3)}
        {windows(137, 62, 3, 3)}
        {/* khối giữa */}
        <path d="M68 98V42h64v56" />
        <path d="M63 42l37-21 37 21z" />
        <circle cx="100" cy="33" r="4.5" />
        <path d="M100 21V7l9 3-9 3" />
        {[76, 88, 112, 124].map((x) => <path key={x} d={`M${x} 50v40`} />)}
        <path d="M70 50h60M70 90h60" />
        <path d="M93 98V80a7 7 0 0 1 14 0v18" />
        {/* mặt đất */}
        <path d="M0 99c40-4 160-4 200 0M30 104c30-2 110-2 140 0" />
      </g>
    </Box>
  );
}
