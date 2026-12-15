import api from './api';

/**
 * Service cho các phân hệ: phòng học, đơn nghỉ, hồ sơ HS, thông báo soạn thủ công, nhắc việc, nhật ký.
 * Gửi tệp dùng multipart: phần "data" là JSON, phần "file" là tệp đính kèm (ảnh/PDF ≤ 5MB).
 */

const get = async (url, params) => (await api.get(url, { params })).data;
const post = async (url, body) => (await api.post(url, body)).data;
const put = async (url, body) => (await api.put(url, body)).data;
const del = async (url) => (await api.delete(url)).data;

/** Tạo FormData {data: JSON, file?}. */
export function toFormData(data, file) {
  const fd = new FormData();
  fd.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  if (file) fd.append('file', file);
  return fd;
}
// axios mặc định Content-Type JSON sẽ biến FormData thành JSON → phải ghi đè multipart
const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };
const postForm = async (url, data, file) => (await api.post(url, toFormData(data, file), MULTIPART)).data;
const putForm = async (url, data, file) => (await api.put(url, toFormData(data, file), MULTIPART)).data;

/** Mở tệp cần xác thực (đính kèm / minh chứng) trong tab mới. */
export async function openFile(url) {
  const res = await api.get(url, { responseType: 'blob' });
  const blobUrl = URL.createObjectURL(res.data);
  window.open(blobUrl, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

/** Tải tệp về máy (VD báo cáo CSV). */
export async function downloadFile(url, params, filename) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const blobUrl = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
}

/** Thông điệp lỗi từ ApiResponse của backend. */
export function errMsg(e, fallback = 'Thao tác thất bại') {
  return e?.response?.data?.message || fallback;
}

export const roomService = {
  list: (activeOnly = false) => get('/rooms', { activeOnly }),
  periods: () => get('/rooms/periods'),
  calendar: (roomId, from, to) => get(`/rooms/${roomId}/calendar`, { from, to }),
  available: (params) => get('/rooms/available', params),
  availableForSlot: (params) => get('/rooms/available-for-slot', params),
  // Admin
  create: (body) => post('/admin/rooms', body),
  update: (id, body) => put(`/admin/rooms/${id}`, body),
  remove: (id) => del(`/admin/rooms/${id}`),
  impact: (id) => get(`/admin/rooms/${id}/impact`),
  deactivate: (id, reason) => put(`/admin/rooms/${id}/deactivate`, { reason }),
  activate: (id) => put(`/admin/rooms/${id}/activate`),
  updatePeriods: (items) => put('/admin/school-periods', items),
  assignToSchedule: (scheduleId, roomId, reason) => put(`/admin/schedules/${scheduleId}/room`, { roomId, reason }),
  scheduleHistory: (scheduleId) => get(`/admin/schedules/${scheduleId}/room-history`),
  bookings: (status) => get('/admin/room-bookings', { status: status || undefined }),
  approveBooking: (id) => put(`/admin/room-bookings/${id}/approve`),
  rejectBooking: (id, reason) => put(`/admin/room-bookings/${id}/reject`, { reason }),
  changeRequests: (status) => get('/admin/room-change-requests', { status: status || undefined }),
  approveChange: (id) => put(`/admin/room-change-requests/${id}/approve`),
  rejectChange: (id, reason) => put(`/admin/room-change-requests/${id}/reject`, { reason }),
  publishSchedule: (classId, semesterId) => post(`/admin/schedules/publish?classId=${classId}&semesterId=${semesterId}`),
  // Giáo viên
  book: (body) => post('/teacher/room-bookings', body),
  myBookings: () => get('/teacher/room-bookings'),
  cancelBooking: (id) => put(`/teacher/room-bookings/${id}/cancel`),
  proposeChange: (body) => post('/teacher/room-change-requests', body),
  myChangeRequests: () => get('/teacher/room-change-requests'),
  cancelChange: (id) => put(`/teacher/room-change-requests/${id}/cancel`),
};

export const leaveService = {
  create: (data, file) => postForm('/leave-requests', data, file),
  update: (id, data, file) => putForm(`/leave-requests/${id}`, data, file),
  mine: () => get('/leave-requests/mine'),
  get: (id) => get(`/leave-requests/${id}`),
  cancel: (id) => put(`/leave-requests/${id}/cancel`),
  history: (id) => get(`/leave-requests/${id}/history`),
  reviewQueue: (status) => get('/leave-requests/review', { status: status || undefined }),
  review: (id, action, note) => put(`/leave-requests/${id}/review`, { action, note }),
  attachmentUrl: (id) => `/leave-requests/${id}/attachment`,
  adminList: (params) => get('/admin/leave-requests', params),
  stats: (params) => get('/admin/leave-requests/stats', params),
  exportCsv: (params) => downloadFile('/admin/leave-requests/export', params, 'bao-cao-don-nghi.csv'),
};

export const profileService = {
  me: () => get('/profiles/me'),
  academicYears: () => get('/profiles/academic-years'),
  updateMe: (data) => put('/profiles/me', data),
  view: (studentId) => get(`/profiles/students/${studentId}`),
  update: (studentId, data) => put(`/profiles/students/${studentId}`, data),
  setStatus: (studentId, status, note) => put(`/profiles/students/${studentId}/status`, { status, note }),
  history: (studentId) => get(`/profiles/students/${studentId}/history`),
  addGuardian: (studentId, g) => post(`/profiles/students/${studentId}/guardians`, g),
  updateGuardian: (studentId, id, g) => put(`/profiles/students/${studentId}/guardians/${id}`, g),
  deleteGuardian: (studentId, id) => del(`/profiles/students/${studentId}/guardians/${id}`),
  saveReward: (studentId, id, data, file) => (id
    ? putForm(`/profiles/students/${studentId}/rewards/${id}`, data, file)
    : postForm(`/profiles/students/${studentId}/rewards`, data, file)),
  deleteReward: (studentId, id) => del(`/profiles/students/${studentId}/rewards/${id}`),
  rewardEvidenceUrl: (studentId, id) => `/profiles/students/${studentId}/rewards/${id}/evidence`,
  saveDiscipline: (studentId, id, data, file) => (id
    ? putForm(`/profiles/students/${studentId}/disciplines/${id}`, data, file)
    : postForm(`/profiles/students/${studentId}/disciplines`, data, file)),
  deleteDiscipline: (studentId, id, reason) => post(`/profiles/students/${studentId}/disciplines/${id}/delete`, { reason }),
  disciplineEvidenceUrl: (studentId, id) => `/profiles/students/${studentId}/disciplines/${id}/evidence`,
  disciplineHistory: (studentId, id) => get(`/profiles/students/${studentId}/disciplines/${id}/history`),
};

export const announcementService = {
  list: (params) => get('/announcements', params),
  get: (id) => get(`/announcements/${id}`),
  create: (data, file) => postForm('/announcements', data, file),
  update: (id, data, file) => putForm(`/announcements/${id}`, data, file),
  send: (id) => put(`/announcements/${id}/send`),
  unschedule: (id) => put(`/announcements/${id}/unschedule`),
  recall: (id, reason) => put(`/announcements/${id}/recall`, { reason }),
  remove: (id) => del(`/announcements/${id}`),
  recipients: (id) => get(`/announcements/${id}/recipients`),
  history: (id) => get(`/announcements/${id}/history`),
  attachmentUrl: (id) => `/announcements/${id}/attachment`,
  classOptions: () => get('/announcements/audience/classes'),
  userOptions: (q) => get('/announcements/audience/users', { q }),
  preview: (audienceScope, audienceValues) => post('/announcements/audience/preview', { audienceScope, audienceValues }),
  // Nhắc việc
  reminders: () => get('/reminders'),
  createReminder: (body) => post('/reminders', body),
  updateReminder: (id, body) => put(`/reminders/${id}`, body),
  cancelReminder: (id) => put(`/reminders/${id}/cancel`),
  auditLogs: (type, limit = 200) => get('/admin/audit-logs', { type: type || undefined, limit }),
};
