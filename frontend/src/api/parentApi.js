import axiosClient from './axiosClient';

const asArray = (value) => (Array.isArray(value) ? value : []);

export const parentApi = {
  async listMyChildren({ signal } = {}) {
    const res = await axiosClient.get('/parents/me/children', { signal });
    return asArray(res.data?.data);
  },

  async getChildProfile(studentId, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}`, { signal });
    return res.data?.data || null;
  },

  async getChildAttendanceSummary(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/attendance-summary`, {
      params,
      signal,
    });
    return res.data?.data || null;
  },

  async listChildRevisionPlans(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/revision-plans`, {
      params,
      signal,
    });
    return asArray(res.data?.data);
  },

  async listChildQuranProgress(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/quran-progress`, {
      params,
      signal,
    });
    return asArray(res.data?.data);
  },

  async listChildEvaluations(studentId, params = {}, { signal } = {}) {
    const res = await axiosClient.get(`/students/${studentId}/evaluations`, {
      params,
      signal,
    });
    return asArray(res.data?.data);
  },

  async listAssignments(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/assignments', { params, signal });
    return asArray(res.data?.data);
  },

  async listOnlineClasses(params = {}, { signal } = {}) {
    const res = await axiosClient.get('/online-classes', { params, signal });
    return asArray(res.data?.data);
  },
};

export default parentApi;
