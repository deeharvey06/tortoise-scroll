import api from '@/services/api';

export async function fetchEvaluationReadiness(accountId) {
  const { data } = await api.get('/evaluation-readiness', {
    params: accountId ? { accountId } : {},
  });
  return data;
}

export async function saveEvaluationProfile(payload) {
  const { data } = await api.put('/evaluation-readiness/profiles', payload);
  return data;
}

export default { fetchEvaluationReadiness, saveEvaluationProfile };
