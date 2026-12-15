import api from './api';

/**
 * Service giáo viên — gọi các API /teacher/*.
 * Quản lý: hồ sơ, lớp dạy, lịch dạy, nhập điểm, lớp chủ nhiệm.
 */
export const teacherService = {
  /** Lấy hồ sơ cá nhân */
  async getProfile() {
    const res = await api.get('/teacher/profile');
    return res.data;
  },

  /** Cập nhật hồ sơ cá nhân */
  async updateProfile(data) {
    const res = await api.put('/teacher/profile', data);
    return res.data;
  },

  /** Lấy môn được phân công dạy */
  async getMySubject() {
    const res = await api.get('/teacher/subject');
    return res.data;
  },

  /** Lấy danh sách lớp dạy + chủ nhiệm */
  async getMyClassrooms() {
    const res = await api.get('/teacher/classrooms');
    return res.data;
  },

  /** Lấy danh sách HS trong lớp */
  async getStudentsByClass(classId) {
    const res = await api.get(`/teacher/class/${classId}/students`);
    return res.data;
  },

  /** Lấy điểm đã nhập cho lớp (theo học kỳ) */
  async getGradesByClass(classId, semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get(`/teacher/class/${classId}/grades`, { params });
    return res.data;
  },

  /** Lấy lịch dạy (theo học kỳ) */
  async getMySchedule(semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get('/teacher/schedule', { params });
    return res.data;
  },

  /** Nhập/cập nhật điểm hàng loạt cho lớp (theo học kỳ) */
  async inputGrades(classId, grades, semesterId) {
    const params = { classId };
    if (semesterId) params.semesterId = semesterId;
    const res = await api.post('/teacher/grades', grades, { params });
    return res.data;
  },

  /** Lấy tất cả điểm HS trong lớp chủ nhiệm (theo học kỳ) */
  async getHomeroomGrades(semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get('/teacher/homeroom/grades', { params });
    return res.data;
  },

  /** Đổi mật khẩu */
  async changePassword(data) {
    const res = await api.put('/change-password', data);
    return res.data;
  },

  /** Lấy danh sách học kỳ (cho filter) */
  async getSemesters() {
    const res = await api.get('/teacher/semesters');
    return res.data;
  },
<<<<<<< HEAD
=======

  /** Xem hồ sơ chi tiết một HS (phải dạy/chủ nhiệm lớp đó) */
  async getStudentProfile(studentId) {
    const res = await api.get(`/teacher/students/${studentId}`);
    return res.data;
  },

  /** Xem điểm của một HS theo kỳ */
  async getStudentGrades(studentId, semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get(`/teacher/students/${studentId}/grades`, { params });
    return res.data;
  },

  // ===== Hạnh kiểm =====

  async setConduct(data) {
    const res = await api.post('/conducts/teacher', data);
    return res.data;
  },

  async listHomeroomConduct(semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get('/conducts/teacher/homeroom', { params });
    return res.data;
  },
>>>>>>> code/unittest
};
