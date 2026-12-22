import axiosClient from './axiosClient';

const asArray = (value) => (Array.isArray(value) ? value : []);

const unwrapList = (res) => ({
  items: asArray(res.data?.data),
  pagination: res.data?.pagination || null,
});

/**
 * Branch Manager API service layer.
 * Strictly relies on server-side JWT branch isolation — never sends foreign branchId params.
 */
export const managerApi = {
  // === BRANCH OVERVIEW ===
  async getMyBranch({ signal } = {}) {
    const res = await axiosClient.get('/branches', { params: { limit: 1 }, signal });
    const list = asArray(res.data?.data);
    return list[0] || null;
  },

  // === GROUPS ===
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

  // === TEACHERS & STAFF USERS ===
  async listTeachers(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/teachers', { params, signal });
    return unwrapList(res);
  },

  async createTeacherUser(payload) {
    const res = await axiosClient.post('/users', {
      email: payload.email,
      password: payload.password,
      role: 'TEACHER',
      fullName: payload.fullName,
    });
    return res.data?.data || null;
  },

  async listBranchUsers(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/users', { params, signal });
    return unwrapList(res);
  },

  async updateUserStatus(userId, payload) {
    const res = await axiosClient.patch(`/users/${userId}/status`, payload);
    return res.data?.data || null;
  },

  // === STUDENTS ===
  async listStudents(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/students', { params, signal });
    return unwrapList(res);
  },

  async getStudentById(studentId, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}`, { signal });
    return res.data?.data || null;
  },

  async createStudent(payload) {
    const res = await axiosClient.post('/students', payload);
    return res.data?.data || null;
  },

  async updateStudent(studentId, payload) {
    const res = await axiosClient.patch(`/students/${studentId}`, payload);
    return res.data?.data || null;
  },

  // === PARENTS & GUARDIAN LINKING ===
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

  // === REPORTS, EVALUATIONS, SESSIONS, BROADCASTS & ACTIVITY ===
  async listSessions(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/sessions', { params, signal });
    return unwrapList(res);
  },

  async getStudentAttendanceSummary(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/attendance-summary`, {
      params,
      signal,
    });
    return res.data?.data || null;
  },

  async listStudentEvaluations(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/evaluations`, {
      params,
      signal,
    });
    return unwrapList(res);
  },

  async broadcastBranchAnnouncement(payload) {
    const res = await axiosClient.post('/notifications/broadcast', {
      title: payload.title,
      message: payload.message,
      ...(payload.roles?.length ? { roles: payload.roles } : {}),
      deliveryChannels: payload.deliveryChannels || ['IN_APP'],
    });
    return res.data?.data || null;
  },

  async listBranchActivity(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/audits', { params, signal });
    return unwrapList(res);
  },
};

export default managerApi;
