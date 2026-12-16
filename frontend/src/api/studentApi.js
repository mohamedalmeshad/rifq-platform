import axiosClient from './axiosClient';

const asArray = (value) => (Array.isArray(value) ? value : []);

export const studentApi = {
  async getProfile(studentId, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}`, { signal });
    return res.data?.data || null;
  },

  async getAttendanceSummary(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/attendance-summary`, {
      params,
      signal,
    });
    return res.data?.data || null;
  },

  async listRevisionPlans(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/revision-plans`, {
      params,
      signal,
    });
    return asArray(res.data?.data);
  },

  async toggleRevisionPlanItem(planId, itemId) {
    const res = await axiosClient.patch(
      `/revision-plans/${planId}/items/${itemId}/toggle`
    );
    return res.data?.data || null;
  },

  async listQuranProgress(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/quran-progress`, {
      params,
      signal,
    });
    return asArray(res.data?.data);
  },

  async getWeaknessAnalytics(studentId, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/weakness-analytics`, {
      signal,
    });
    return res.data?.data || null;
  },

  async listEvaluations(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/evaluations`, {
      params,
      signal,
    });
    return asArray(res.data?.data);
  },

  async listOnlineClasses(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/online-classes', { params, signal });
    return asArray(res.data?.data);
  },

  async listGroups(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/groups', { params, signal });
    return asArray(res.data?.data);
  },

  async listSessions(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/sessions', { params, signal });
    return asArray(res.data?.data);
  },

  async listAssignments(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/assignments', { params, signal });
    return asArray(res.data?.data);
  },

  async submitAssignment(assignmentId, payload) {
    const res = await axiosClient.post(`/assignments/${assignmentId}/submissions`, payload);
    return res.data?.data || null;
  },
};

export default studentApi;
