import axiosClient from './axiosClient';

const asArray = (value) => (Array.isArray(value) ? value : []);

const unwrapList = (res) => ({
  items: asArray(res.data?.data),
  pagination: res.data?.pagination || null,
});

/**
 * System Admin API service layer — academy-wide multi-branch management.
 */
export const adminApi = {
  // === BRANCHES ===
  async listBranches(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/branches', { params, signal });
    return unwrapList(res);
  },

  async getBranchById(branchId, { signal } = {}) {
    const res = await axiosClient.get(`/branches/${branchId}`, { signal });
    return res.data?.data || null;
  },

  async createBranch(payload) {
    const res = await axiosClient.post('/branches', payload);
    return res.data?.data || null;
  },

  async updateBranch(branchId, payload) {
    const res = await axiosClient.patch(`/branches/${branchId}`, payload);
    return res.data?.data || null;
  },

  // === USERS & ROLES ===
  async listUsers(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/users', { params, signal });
    return unwrapList(res);
  },

  async createStaffUser(payload) {
    const res = await axiosClient.post('/users', payload);
    return res.data?.data || null;
  },

  async updateUserStatus(userId, payload) {
    const res = await axiosClient.patch(`/users/${userId}/status`, payload);
    return res.data?.data || null;
  },

  // === GLOBAL TEACHERS, STUDENTS & PARENTS ===
  async listTeachers(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/teachers', { params, signal });
    return unwrapList(res);
  },

  async listStudents(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/students', { params, signal });
    return unwrapList(res);
  },

  async createStudent(payload) {
    const res = await axiosClient.post('/students', payload);
    return res.data?.data || null;
  },

  async updateStudent(studentId, payload) {
    const res = await axiosClient.patch(`/students/${studentId}`, payload);
    return res.data?.data || null;
  },

  async listParents(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/parents', { params, signal });
    return unwrapList(res);
  },

  async createParent(payload) {
    const res = await axiosClient.post('/parents', payload);
    return res.data?.data || null;
  },

  async linkParentStudent(parentId, studentId) {
    const res = await axiosClient.post(`/parents/${parentId}/link-student`, { studentId });
    return res.data?.data || null;
  },

  async unlinkParentStudent(parentId, studentId) {
    const res = await axiosClient.delete(`/parents/${parentId}/unlink-student/${studentId}`);
    return res.data?.data || null;
  },

  // === GLOBAL GROUPS ===
  async listGroups(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/groups', { params, signal });
    return unwrapList(res);
  },

  async getGroupById(groupId, { signal } = {}) {
    const res = await axiosClient.get(`/groups/${groupId}`, { signal });
    return res.data?.data || null;
  },

  async createGroup(payload) {
    const res = await axiosClient.post('/groups', payload);
    return res.data?.data || null;
  },

  async updateGroup(groupId, payload) {
    const res = await axiosClient.patch(`/groups/${groupId}`, payload);
    return res.data?.data || null;
  },

  async enrollStudentInGroup(groupId, studentId) {
    const res = await axiosClient.post(`/groups/${groupId}/students`, { studentId });
    return res.data?.data || null;
  },

  async removeStudentFromGroup(groupId, studentId) {
    const res = await axiosClient.delete(`/groups/${groupId}/students/${studentId}`);
    return res.data?.data || null;
  },

  // === BROADCASTS & ACTIVITY LOG ===
  async broadcastAnnouncement(payload) {
    const res = await axiosClient.post('/notifications/broadcast', payload);
    return res.data?.data || null;
  },

  async listActivityLogs(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/audits', { params, signal });
    return unwrapList(res);
  },
};

export default adminApi;
