import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import { ArrowBackRounded } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import StudentRecord from './StudentRecord';

/** Trang hồ sơ HS cho Admin (/admin/students/:studentId/profile) và GV (/teacher/students/:studentId/profile). */
export default function StudentRecordPage() {
  const { studentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';
  return (
    <Box>
      <Button size="small" startIcon={<ArrowBackRounded />} sx={{ mb: 1 }}
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(isAdmin ? '/admin/students' : `/teacher/students/${studentId}`))}>
        Quay lại
      </Button>
      <StudentRecord studentId={Number(studentId)} overline={isAdmin ? 'Quản trị · Hồ sơ học sinh' : 'Giáo viên · Hồ sơ học sinh'} />
    </Box>
  );
}
