import axiosClient from './axiosClient';

const asArray = (value) => (Array.isArray(value) ? value : []);

const unwrapList = (res) => ({
  items: asArray(res.data?.data),
  pagination: res.data?.pagination || null,
});

export const teacherApi = {
  // === GROUPS & STUDENTS ===
  async listGroups(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/groups', { params, signal });
    return unwrapList(res);
  },

  async getGroupById(groupId, { signal } = {}) {
    const res = await axiosClient.get(`/groups/${groupId}`, { signal });
    return res.data?.data || null;
  },

  async listStudents(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/students', { params, signal });
    return unwrapList(res);
  },

  async getStudentAttendanceSummary(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/attendance-summary`, {
      params,
      signal,
    });
    return res.data?.data || null;
  },

  // === SESSIONS & ATTENDANCE ===
  async listSessions(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/sessions', { params, signal });
    return unwrapList(res);
  },

  async createSession(payload) {
    const res = await axiosClient.post('/sessions', payload);
    return res.data?.data || null;
  },

  async updateSession(sessionId, payload) {
    const res = await axiosClient.patch(`/sessions/${sessionId}`, payload);
    return res.data?.data || null;
  },

  async getSessionAttendance(sessionId, { signal } = {}) {
    const res = await axiosClient.get(`/sessions/${sessionId}/attendance`, { signal });
    return res.data?.data || null;
  },

  async recordSessionAttendance(sessionId, records) {
    const res = await axiosClient.post(`/sessions/${sessionId}/attendance`, { records });
    return res.data?.data || null;
  },

  // === QURAN PROGRESS & ANALYTICS ===
  async logQuranProgress(payload) {
    const res = await axiosClient.post('/quran-progress', payload);
    return res.data?.data || null;
  },

  async listStudentQuranProgress(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/quran-progress`, {
      params,
      signal,
    });
    return unwrapList(res);
  },

  async getStudentWeaknessAnalytics(studentId, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/weakness-analytics`, {
      signal,
    });
    return res.data?.data || null;
  },

  // === REVISION PLANS ===
  async listStudentRevisionPlans(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/revision-plans`, {
      params,
      signal,
    });
    return unwrapList(res);
  },

  async generateRevisionPlan(payload) {
    const res = await axiosClient.post('/revision-plans/generate', payload);
    return res.data?.data || null;
  },

  async updateDraftRevisionPlan(planId, items) {
    const res = await axiosClient.patch(`/revision-plans/${planId}`, { items });
    return res.data?.data || null;
  },

  async transitionRevisionPlanStatus(planId, status) {
    const res = await axiosClient.patch(`/revision-plans/${planId}/status`, { status });
    return res.data?.data || null;
  },

  async approveAndActivateRevisionPlan(planId) {
    await axiosClient.patch(`/revision-plans/${planId}/status`, { status: 'APPROVED' });
    const activeRes = await axiosClient.patch(`/revision-plans/${planId}/status`, {
      status: 'ACTIVE',
    });
    return activeRes.data?.data || null;
  },

  async toggleRevisionPlanItem(planId, itemId) {
    const res = await axiosClient.patch(`/revision-plans/${planId}/items/${itemId}/toggle`);
    return res.data?.data || null;
  },

  // === ASSIGNMENTS & SUBMISSIONS ===
  async listAssignments(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/assignments', { params, signal });
    return unwrapList(res);
  },

  async createAssignment(payload) {
    const res = await axiosClient.post('/assignments', payload);
    return res.data?.data || null;
  },

  async listAssignmentSubmissions(assignmentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/assignments/${assignmentId}/submissions`, {
      params,
      signal,
    });
    return unwrapList(res);
  },

  async gradeSubmission(submissionId, payload) {
    const res = await axiosClient.patch(`/submissions/${submissionId}/grade`, payload);
    return res.data?.data || null;
  },

  // === HYBRID ONLINE CLASSES ===
  async listOnlineClasses(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/online-classes', { params, signal });
    return unwrapList(res);
  },

  async createOnlineClass(payload) {
    const res = await axiosClient.post('/online-classes', payload);
    return res.data?.data || null;
  },

  async updateOnlineClass(onlineClassId, payload) {
    const res = await axiosClient.patch(`/online-classes/${onlineClassId}`, payload);
    return res.data?.data || null;
  },

  async deleteOnlineClass(onlineClassId) {
    const res = await axiosClient.delete(`/online-classes/${onlineClassId}`);
    return res.data?.data || null;
  },

  // === EVALUATIONS ===
  async listStudentEvaluations(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/evaluations`, {
      params,
      signal,
    });
    return unwrapList(res);
  },

  async createEvaluation(payload) {
    const res = await axiosClient.post('/evaluations', payload);
    return res.data?.data || null;
  },
};

export default teacherApi;
