import api from '@/services/api';

export async function fetchDevelopmentPlan(signal) {
  const { data } = await api.get('/development-plan', { signal });
  return data;
}

export async function saveDevelopmentPlan(payload) {
  const { data } = await api.put('/development-plan', payload);
  return data;
}

export default { fetchDevelopmentPlan, saveDevelopmentPlan };
