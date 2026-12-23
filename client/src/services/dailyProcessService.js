import api from '@/services/api';

export async function fetchDailyProcess(date, signal) {
  const { data } = await api.get('/daily-process', {
    params: { date },
    signal,
  });
  return data;
}

export async function saveDailyProcess(payload) {
  const { data } = await api.put('/daily-process', payload);
  return data;
}

export default { fetchDailyProcess, saveDailyProcess };
