import api from './api';

/**
 * Service thông báo in-app — gọi các API /notifications/*.
 * Mọi role đã đăng nhập đều dùng được.
 */
export const notificationService = {
  async list() {
    const res = await api.get('/notifications');
    return res.data;
  },
  async unreadCount() {
    const res = await api.get('/notifications/unread-count');
    return res.data?.data?.count ?? 0;
  },
  async markRead(id) {
    const res = await api.put(`/notifications/${id}/read`);
    return res.data;
  },
  async markAllRead() {
    const res = await api.put('/notifications/read-all');
    return res.data;
  },
};
