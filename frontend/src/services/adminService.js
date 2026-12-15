import api from './api';

/**
 * Service quản trị viên — gọi các API /admin/*.
 * Quản lý: người dùng, học sinh, giáo viên, lớp, môn, lịch học.
 */
export const adminService = {
  // ===== Người dùng =====

  /** Lấy danh sách tất cả người dùng */
  async getAllUsers() {
    const res = await api.get('/admin/users');
    return res.data;
  },

  /** Lấy thông tin người dùng theo ID */
  async getUserById(userId) {
    const res = await api.get(`/admin/users/${userId}`);
    return res.data;
  },

  /** Xóa người dùng */
  async deleteUser(userId) {
    const res = await api.delete(`/admin/users/${userId}`);
    return res.data;
  },

  /** Đặt lại mật khẩu về "123456" */
  async resetPassword(userId) {
    const res = await api.put(`/admin/users/${userId}/reset-password`);
    return res.data;
  },

  /** Khóa tài khoản (ban) */
  async banUser(userId) {
    const res = await api.put(`/admin/users/${userId}/ban`);
    return res.data;
  },

  /** Mở khóa tài khoản */
  async unbanUser(userId) {
    const res = await api.put(`/admin/users/${userId}/unban`);
    return res.data;
  },

  // ===== Duyệt đăng ký =====

  async getPendingRegistrations() {
    const res = await api.get('/admin/registrations/pending');
    return res.data;
  },

  async approveRegistration(userId) {
    const res = await api.put(`/admin/registrations/${userId}/approve`);
    return res.data;
  },

  async rejectRegistration(userId, reason) {
    const res = await api.put(`/admin/registrations/${userId}/reject`, { reason });
    return res.data;
  },

  // ===== Học sinh =====

  /** Lấy danh sách tất cả học sinh */
  async getAllStudents() {
    const res = await api.get('/admin/students');
    return res.data;
  },

  /** Lấy thông tin học sinh theo ID */
  async getStudentById(studentId) {
    const res = await api.get(`/admin/students/${studentId}`);
    return res.data;
  },

  /** Gán học sinh vào lớp */
  async assignStudentToClass(studentId, classId) {
    const res = await api.put(`/admin/students/${studentId}/class/${classId}`);
    return res.data;
  },

  /** Xóa học sinh khỏi lớp */
  async removeStudentFromClass(studentId) {
    const res = await api.delete(`/admin/students/${studentId}/class`);
    return res.data;
  },

  // ===== Giáo viên =====

  /** Lấy danh sách tất cả giáo viên */
  async getAllTeachers() {
    const res = await api.get('/admin/teachers');
    return res.data;
  },

  /** Lấy thông tin giáo viên theo ID */
  async getTeacherById(teacherId) {
    const res = await api.get(`/admin/teachers/${teacherId}`);
    return res.data;
  },

  /** Phân công giáo viên dạy môn */
  async assignTeacherToSubject(teacherId, subjectId) {
    const res = await api.put(`/admin/teachers/${teacherId}/subject/${subjectId}`);
    return res.data;
  },

  // ===== Lớp học =====

  /** Lấy danh sách tất cả lớp học */
  async getAllClassrooms() {
    const res = await api.get('/admin/classrooms');
    return res.data;
  },

  /** Lấy lớp học theo năm học */
  async getClassroomsByYear(yearId) {
    const res = await api.get(`/admin/classrooms/year/${yearId}`);
    return res.data;
  },

  /** Lấy thông tin lớp theo ID */
  async getClassroomById(classId) {
    const res = await api.get(`/admin/classrooms/${classId}`);
    return res.data;
  },

  /** Tạo lớp học mới */
  async createClassroom(data) {
    const res = await api.post('/admin/classrooms', data);
    return res.data;
  },

  /** Cập nhật thông tin lớp */
  async updateClassroom(classId, data) {
    const res = await api.put(`/admin/classrooms/${classId}`, data);
    return res.data;
  },

  /** Xóa lớp học */
  async deleteClassroom(classId) {
    const res = await api.delete(`/admin/classrooms/${classId}`);
    return res.data;
  },

  /** Gán giáo viên chủ nhiệm cho lớp */
  async setHomeroomTeacher(classId, teacherId) {
    const res = await api.put(`/admin/classrooms/${classId}/homeroom/${teacherId}`);
    return res.data;
  },

  // ===== Môn học =====

  /** Lấy danh sách tất cả môn học */
  async getAllSubjects() {
    const res = await api.get('/admin/subjects');
    return res.data;
  },

  /** Lấy thông tin môn theo ID */
  async getSubjectById(subjectId) {
    const res = await api.get(`/admin/subjects/${subjectId}`);
    return res.data;
  },

  /** Tạo môn học mới */
  async createSubject(data) {
    const res = await api.post('/admin/subjects', data);
    return res.data;
  },

  /** Cập nhật thông tin môn */
  async updateSubject(subjectId, data) {
    const res = await api.put(`/admin/subjects/${subjectId}`, data);
    return res.data;
  },

  /** Xóa môn học */
  async deleteSubject(subjectId) {
    const res = await api.delete(`/admin/subjects/${subjectId}`);
    return res.data;
  },

  // ===== Lịch học =====

  /** Lấy tất cả lịch học */
  async getAllSchedules() {
    const res = await api.get('/admin/schedules');
    return res.data;
  },

  /** Lấy lịch theo lớp (và tùy chọn theo học kỳ) */
  async getSchedulesByClass(classId, semesterId) {
    const params = semesterId ? { semesterId } : {};
    const res = await api.get(`/admin/schedules/class/${classId}`, { params });
    return res.data;
  },

  /** Tạo tiết học mới */
  async createSchedule(data) {
    const res = await api.post('/admin/schedules', data);
    return res.data;
  },

  /** Cập nhật tiết học */
  async updateSchedule(scheduleId, data) {
    const res = await api.put(`/admin/schedules/${scheduleId}`, data);
    return res.data;
  },

  /** Xóa tiết học */
  async deleteSchedule(scheduleId) {
    const res = await api.delete(`/admin/schedules/${scheduleId}`);
    return res.data;
  },

  // ===== Năm học =====

  /** Lấy tất cả năm học */
  async getAllAcademicYears() {
    const res = await api.get('/admin/academic-years');
    return res.data;
  },

  /** Tạo năm học mới */
  async createAcademicYear(data) {
    const res = await api.post('/admin/academic-years', data);
    return res.data;
  },

  /** Cập nhật năm học */
  async updateAcademicYear(id, data) {
    const res = await api.put(`/admin/academic-years/${id}`, data);
    return res.data;
  },

  /** Xóa năm học */
  async deleteAcademicYear(id) {
    const res = await api.delete(`/admin/academic-years/${id}`);
    return res.data;
  },

  // ===== Học kỳ =====

  /** Lấy tất cả học kỳ */
  async getAllSemesters() {
    const res = await api.get('/admin/semesters');
    return res.data;
  },

  /** Lấy học kỳ theo năm học */
  async getSemestersByYear(yearId) {
    const res = await api.get(`/admin/semesters/year/${yearId}`);
    return res.data;
  },

  /** Lấy học kỳ hiện tại */
  async getCurrentSemester() {
    const res = await api.get('/admin/semesters/current');
    return res.data;
  },

  /** Tạo học kỳ mới */
  async createSemester(data) {
    const res = await api.post('/admin/semesters', data);
    return res.data;
  },

  /** Cập nhật học kỳ */
  async updateSemester(id, data) {
    const res = await api.put(`/admin/semesters/${id}`, data);
    return res.data;
  },

  /** Xóa học kỳ */
  async deleteSemester(id) {
    const res = await api.delete(`/admin/semesters/${id}`);
    return res.data;
  },

  /** Kích hoạt học kỳ */
  async setCurrentSemester(id) {
    const res = await api.put(`/admin/semesters/${id}/set-current`);
    return res.data;
  },
};

