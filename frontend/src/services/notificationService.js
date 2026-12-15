import api from './api';

export const NOTIFICATIONS_CHANGED_EVENT = 'notifications:changed';
const publishChanges = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));

/**
 * Service thông báo in-app — gọi các API /notifications/*.
 * Mọi role đã đăng nhập đều dùng được.
 */
export const notificationService = {
  /** params: { status: UNREAD|READ|ARCHIVED|ALL, type, q } — mặc định: các thông báo chưa lưu trữ. */
  async list(params) {
    const res = await api.get('/notifications', { params });
    return res.data;
  },
  async detail(id) {
    const res = await api.get(`/notifications/${id}`);
    return res.data;
  },
  async unreadCount() {
    const res = await api.get('/notifications/unread-count');
    return res.data?.data?.count ?? 0;
  },
  async markRead(id) {
    const res = await api.put(`/notifications/${id}/read`);
    publishChanges();
    return res.data;
  },
  async markAllRead() {
    const res = await api.put('/notifications/read-all');
    publishChanges();
    return res.data;
  },
  async archive(id) {
    const res = await api.put(`/notifications/${id}/archive`);
    publishChanges();
    return res.data;
  },
  async unarchive(id) {
    const res = await api.put(`/notifications/${id}/unarchive`);
    publishChanges();
    return res.data;
  },
  attachmentUrl: (id) => `/notifications/${id}/attachment`,
};
