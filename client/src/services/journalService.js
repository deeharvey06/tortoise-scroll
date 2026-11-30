import api from '@/services/api';

export async function fetchEntries(params = {}) {
  const { data } = await api.get('/journal', { params });
  return data;
}

export async function fetchEntry(id) {
  const { data } = await api.get(`/journal/${id}`);
  return data;
}

export async function createEntry(payload) {
  const { data } = await api.post('/journal', payload);
  return data;
}

export async function updateEntry(id, payload) {
  const { data } = await api.put(`/journal/${id}`, payload);
  return data;
}

export async function deleteEntry(id) {
  await api.delete(`/journal/${id}`);
}

export async function uploadScreenshot(entryId, file, caption) {
  const form = new FormData();
  form.append('file', file);
  if (caption) form.append('caption', caption);
  const { data } = await api.post(`/journal/${entryId}/images`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateScreenshotCaption(entryId, imageId, caption) {
  const { data } = await api.put(`/journal/${entryId}/images/${imageId}`, {
    caption,
  });
  return data;
}

export async function deleteScreenshot(entryId, imageId) {
  const { data } = await api.delete(`/journal/${entryId}/images/${imageId}`);
  return data;
}

export default {
  fetchEntries,
  fetchEntry,
  createEntry,
  updateEntry,
  deleteEntry,
  uploadScreenshot,
  updateScreenshotCaption,
  deleteScreenshot,
};
