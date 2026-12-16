import axiosClient from './axiosClient';

export const notificationsApi = {
  async listNotifications(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/notifications', { params, signal });
    const payload = res.data?.data;
    return {
      notifications: Array.isArray(payload?.notifications) ? payload.notifications : [],
      unreadCount: Number(payload?.unreadCount) || 0,
      pagination: res.data?.pagination || null,
    };
  },

  async markAsRead(notificationId) {
    const res = await axiosClient.patch(`/notifications/${notificationId}/read`);
    return res.data?.data || null;
  },

  async markAllAsRead() {
    const res = await axiosClient.patch('/notifications/read-all');
    return res.data?.data || null;
  },
};

export default notificationsApi;
