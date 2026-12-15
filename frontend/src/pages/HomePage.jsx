import { useNavigate } from 'react-router-dom';
import { useThemeMode } from '../context/useThemeMode';
import {
  Box, Typography, Button, Container, IconButton, Tooltip, Divider,
  Table, TableHead, TableBody, TableRow, TableCell,
} from '@mui/material';
import { LightModeOutlined, DarkModeOutlined } from '@mui/icons-material';
import { useTokens, FONT_SANS, FONT_SCRIPT } from '../theme/tokens';
import { SCHOOL_INFO } from '../constants';
import { SchoolBrand } from '../components/AuthBrand';
import { CLASSIFICATIONS } from '../constants';

/* ─────────────── dữ liệu trình bày ─────────────── */

const AUDIENCES = [
  {
    label: 'Dành cho Học sinh',
    lead: 'Theo dõi kết quả học tập của chính mình, đúng như sổ điểm của lớp.',
    items: [
      'Xem bảng điểm theo từng học kỳ: điểm thường xuyên, giữa kỳ, cuối kỳ và điểm trung bình môn',
      'Xem xếp loại học lực và hạnh kiểm từng học kỳ',
      'Tra cứu thời khóa biểu của lớp theo tuần',
      'Cập nhật hồ sơ cá nhân, nhận thông báo từ nhà trường',
    ],
  },
  {
    label: 'Dành cho Giáo viên',
    lead: 'Nhập điểm và theo dõi lớp mà không cần sổ giấy hay bảng tính rời.',
    items: [
      'Nhập điểm TX / GK / CK cho các lớp được phân công giảng dạy',
      'Quản lý lớp chủ nhiệm: danh sách, sĩ số, kết quả học tập',
      'Đánh giá hạnh kiểm học sinh lớp chủ nhiệm theo học kỳ',
      'Xem lịch dạy và thống kê kết quả theo lớp, theo môn',
    ],
  },
  {
    label: 'Dành cho Nhà trường',
    lead: 'Quản trị viên thiết lập khung năm học và giữ cho số liệu nhất quán.',
    items: [
      'Quản lý năm học, học kỳ; mở và đóng học kỳ',
      'Quản lý lớp học, môn học, phân công giáo viên và xếp thời khóa biểu',
      'Duyệt tài khoản đăng ký của học sinh và giáo viên',
      'Khóa sổ điểm khi hết hạn nhập, gửi thông báo đến người dùng',
    ],
  },
];

const PROCESS = [
  { title: 'Mở học kỳ', desc: 'Nhà trường tạo năm học, học kỳ và đặt thời hạn nhập điểm.' },
  { title: 'Xếp lớp & thời khóa biểu', desc: 'Phân học sinh vào lớp, phân công giáo viên chủ nhiệm, giáo viên bộ môn và lập thời khóa biểu.' },
  { title: 'Nhập điểm', desc: 'Giáo viên bộ môn nhập điểm thường xuyên, giữa kỳ, cuối kỳ; học sinh xem được ngay sau khi lưu.' },
  { title: 'Khóa sổ', desc: 'Hết hạn nhập điểm, nhà trường khóa sổ để số liệu không bị thay đổi.' },
  { title: 'Tổng kết', desc: 'Hệ thống tính điểm trung bình, xếp loại học lực; giáo viên chủ nhiệm chốt hạnh kiểm.' },
];

const SCALE = [
  { ...CLASSIFICATIONS.EXCELLENT, range: '≥ 8,0', tone: 'success' },
  { ...CLASSIFICATIONS.GOOD, range: '6,5 – dưới 8,0', tone: 'primary' },
  { ...CLASSIFICATIONS.AVERAGE, range: '5,0 – dưới 6,5', tone: 'warning' },
  { ...CLASSIFICATIONS.WEAK, range: 'dưới 5,0', tone: 'accent' },
];

/* ═══════════════════ TRANG CHỦ ═══════════════════ */

export default function HomePage() {
  const navigate = useNavigate();
  const { toggleTheme } = useThemeMode();
  const t = useTokens();

  const sectionHead = (overline, title) => (
    <Box sx={{ mb: 3 }}>
      <Typography variant="overline" component="div" sx={{ color: t.accent }}>{overline}</Typography>
      <Typography variant="h5" component="h2" sx={{ color: t.ink }}>{title}</Typography>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: t.bg, color: t.ink }}>

      {/* ── HEADER ── */}
      <Box component="header" sx={{ backgroundColor: t.paper, borderBottom: `1px solid ${t.border}` }}>
        <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, height: 64 }}>
          <Box onClick={() => navigate('/')} sx={{ cursor: 'pointer', minWidth: 0 }}>
            <SchoolBrand size={34} />
          </Box>

          <Box sx={{ flex: 1 }} />

          <Tooltip title={t.isDark ? 'Chế độ sáng' : 'Chế độ tối'}>
            <IconButton onClick={toggleTheme} size="small" sx={{ color: t.muted, '&:hover': { color: t.ink, backgroundColor: t.subtle } }}>
              {t.isDark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Button variant="outlined" onClick={() => navigate('/register')} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
            Đăng ký
          </Button>
          <Button variant="contained" onClick={() => navigate('/login')}>
            Đăng nhập
          </Button>
        </Container>
      </Box>

      {/* ── MỞ ĐẦU ── */}
      <Box sx={{ backgroundColor: t.paper, borderBottom: `1px solid ${t.border}` }}>
        <Container maxWidth="lg" sx={{
          py: { xs: 5, md: 7 }, display: 'grid', gap: { xs: 4, md: 5 }, alignItems: 'center',
          gridTemplateColumns: { xs: '1fr', md: '1.15fr 1fr' },
        }}>
          <Box sx={{ maxWidth: 760 }}>
            <Typography variant="overline" component="div" sx={{ color: t.accent, mb: 1 }}>
              Hệ thống quản lý học vụ trường phổ thông
            </Typography>
            <Typography variant="h3" component="h1" sx={{
              color: t.ink, fontSize: { xs: '1.9rem', md: '2.4rem' }, lineHeight: 1.2, mb: 2.5,
            }}>
              Sổ điểm, thời khóa biểu và hồ sơ học sinh trong một hệ thống thống nhất
            </Typography>
            <Typography sx={{ color: t.muted, fontSize: { xs: '0.95rem', md: '1.05rem' }, lineHeight: 1.75, mb: 1.5 }}>
              Quản lý Học tập giúp nhà trường tổ chức năm học theo từng học kỳ: xếp lớp, phân công giảng dạy,
              lập thời khóa biểu, thu điểm từ giáo viên bộ môn và tổng kết học lực, hạnh kiểm cho từng học sinh.
            </Typography>
            <Typography sx={{ color: t.muted, fontSize: { xs: '0.95rem', md: '1.05rem' }, lineHeight: 1.75, mb: 4 }}>
              Mỗi người dùng chỉ thấy phần việc của mình — học sinh xem kết quả, giáo viên nhập điểm,
              quản trị viên điều hành và khóa sổ.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button variant="contained" size="large" onClick={() => navigate('/login')}>
                Đăng nhập hệ thống
              </Button>
              <Button variant="outlined" size="large" onClick={() => navigate('/register')}>
                Đăng ký tài khoản
              </Button>
            </Box>
            <Typography variant="body2" sx={{ color: t.faint, mt: 1.5 }}>
              Tài khoản mới cần được quản trị viên nhà trường duyệt trước khi sử dụng.
            </Typography>
          </Box>
          {/* Ảnh trường + khẩu hiệu, đồng bộ với banner trong hệ thống */}
          <Box sx={{
            position: 'relative', borderRadius: 4, overflow: 'hidden', minHeight: { xs: 200, md: 320 },
            background: `linear-gradient(180deg, rgba(21,42,82,0) 40%, rgba(21,42,82,.85) 100%), url(${SCHOOL_INFO.photo}) center / cover`,
            boxShadow: '0 16px 40px rgba(28,64,120,.22)', display: 'flex', alignItems: 'flex-end', p: 3,
          }}>
            <Typography sx={{ fontFamily: FONT_SCRIPT, fontSize: { xs: '1.5rem', md: '1.9rem' }, color: '#fff', lineHeight: 1.25, textShadow: '0 2px 8px rgba(0,0,0,.35)' }}>
              {SCHOOL_INFO.quote.join(' ')}
            </Typography>
          </Box>
        </Container>
      </Box>

      {/* ── CHỨC NĂNG THEO ĐỐI TƯỢNG ── */}
      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        {sectionHead('Chức năng', 'Ai dùng hệ thống, và dùng để làm gì')}
        <Box sx={{ borderTop: `2px solid ${t.rule}` }}>
          {AUDIENCES.map((a) => (
            <Box key={a.label} sx={{
              display: 'grid', gridTemplateColumns: { xs: '1fr', md: '280px 1fr' }, gap: { xs: 1.5, md: 4 },
              py: 3, borderBottom: `1px solid ${t.border}`,
            }}>
              <Box>
                <Typography variant="h6" component="h3" sx={{ color: t.ink, fontSize: '1.1rem', mb: 0.5 }}>{a.label}</Typography>
                <Typography variant="body2" sx={{ color: t.muted, lineHeight: 1.6 }}>{a.lead}</Typography>
              </Box>
              <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 0.75 }}>
                {a.items.map((it) => (
                  <Typography key={it} component="li" variant="body2" sx={{ color: t.ink, lineHeight: 1.65, '&::marker': { color: t.faint } }}>
                    {it}
                  </Typography>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      </Container>

      {/* ── QUY TRÌNH MỘT HỌC KỲ + THANG XẾP LOẠI ── */}
      <Box sx={{ backgroundColor: t.paper, borderTop: `1px solid ${t.border}`, borderBottom: `1px solid ${t.border}` }}>
        <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' }, gap: { xs: 5, md: 6 } }}>
            {/* Quy trình */}
            <Box>
              {sectionHead('Quy trình', 'Một học kỳ trên hệ thống')}
              <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, borderTop: `2px solid ${t.rule}` }}>
                {PROCESS.map((step, i) => (
                  <Box component="li" key={step.title} sx={{
                    display: 'flex', gap: 2.5, py: 2, borderBottom: `1px solid ${t.border}`,
                  }}>
                    <Typography className="tabular" sx={{
                      fontFamily: FONT_SANS, fontWeight: 700, fontSize: '1.35rem', lineHeight: 1.2,
                      color: t.accent, width: 28, flexShrink: 0,
                    }}>
                      {i + 1}.
                    </Typography>
                    <Box>
                      <Typography sx={{ fontWeight: 600, color: t.ink, mb: 0.25 }}>{step.title}</Typography>
                      <Typography variant="body2" sx={{ color: t.muted, lineHeight: 1.6 }}>{step.desc}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Thang xếp loại */}
            <Box>
              {sectionHead('Tham khảo', 'Thang xếp loại học lực')}
              <Box sx={{ border: `1px solid ${t.border}`, borderRadius: 1, overflow: 'hidden' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Xếp loại</TableCell>
                      <TableCell align="center">Điểm trung bình</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {SCALE.map((row) => (
                      <TableRow key={row.label}>
                        <TableCell sx={{ fontWeight: 600, color: t[row.tone] }}>{row.label}</TableCell>
                        <TableCell align="center" className="tabular" sx={{ color: t.ink }}>{row.range}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
              <Typography variant="body2" sx={{ color: t.muted, mt: 1.5, lineHeight: 1.6 }}>
                Điểm số tính theo thang 10. Trên bảng điểm, điểm dưới 5,0 được ghi bằng màu đỏ như mực chấm bài.
                Hạnh kiểm được xếp loại Tốt, Khá, Trung bình hoặc Yếu do giáo viên chủ nhiệm đánh giá.
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ── FOOTER ── */}
      <Box component="footer">
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Box sx={{
            display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2,
            justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' },
          }}>
            <SchoolBrand size={26} compact />
            <Typography variant="body2" sx={{ color: t.muted }}>
              Liên hệ: duonghoangfc6@gmail.com · 0392 313 869 · TP. Đà Nẵng
            </Typography>
          </Box>
          <Divider sx={{ my: 2.5 }} />
          <Typography variant="caption" sx={{ color: t.faint }}>
            © {new Date().getFullYear()} Quản lý Học tập (QLHT) — Made by YangD.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
