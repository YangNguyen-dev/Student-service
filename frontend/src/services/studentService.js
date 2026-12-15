import api from './api';

/**
 * Service học sinh — gọi các API /students/*.
 * Quản lý: hồ sơ, điểm, lịch học, lớp.
 */
export const studentService = {
  /** Lấy hồ sơ cá nhân */
  async getProfile() {
    const res = await api.get('/students/profile');
    return res.data;
  },

  /** Cập nhật hồ sơ cá nhân */
  async updateProfile(data) {
    const res = await api.put('/students/profile', data);
    return res.data;
  },

  /** Lấy bảng điểm (theo học kỳ) */
  async getGrades(semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get('/students/grades', { params });
    return res.data;
  },

  /** Lấy thời khóa biểu (theo học kỳ) */
  async getSchedule(semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get('/students/schedule', { params });
    return res.data;
  },

  /** Lấy thông tin lớp học */
  async getClassroom() {
    const res = await api.get('/students/classroom');
    return res.data;
  },

  /** Đổi mật khẩu */
  async changePassword(data) {
    const res = await api.put('/change-password', data);
    return res.data;
  },

  /** Lấy danh sách học kỳ (cho filter) */
  async getSemesters() {
    const res = await api.get('/students/semesters');
    return res.data;
  },
<<<<<<< HEAD
=======

  /** Xem hạnh kiểm của mình */
  async getMyConduct(semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get('/conducts/student/me', { params });
    return res.data;
  },
>>>>>>> code/unittest
};
