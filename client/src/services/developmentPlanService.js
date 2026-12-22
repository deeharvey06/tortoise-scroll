import api from '@/services/api';

export async function fetchDevelopmentPlan(signal) {
  const { data } = await api.get('/development-plan', { signal });
  return data;
}

export async function fetchDevelopmentPlans(signal) {
  return fetchDevelopmentPlan(signal);
}

export async function createDevelopmentPlan(payload) {
  const { data } = await api.post('/development-plan', payload);
  return data;
}

export async function updateDevelopmentPlan(id, payload) {
  const { data } = await api.put(`/development-plan/${id}`, payload);
  return data;
}

export async function archiveDevelopmentPlan(id) {
  const { data } = await api.patch(`/development-plan/${id}/archive`);
  return data;
}

export default {
  fetchDevelopmentPlan,
  fetchDevelopmentPlans,
  createDevelopmentPlan,
  updateDevelopmentPlan,
  archiveDevelopmentPlan,
};
