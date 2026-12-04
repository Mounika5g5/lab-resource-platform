import api from './client';

export const uploadFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post('/files/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getDownloadToken = (storedFileName, originalFileName, contentType) =>
  api.get('/files/token', {
    params: { storedFileName, originalFileName, contentType },
  });

export const getDownloadUrlByToken = (token) => {
  const baseUrl = import.meta.env.VITE_API_URL || '/api';
  return `${baseUrl.replace(/\/$/, '')}/files/download?token=${encodeURIComponent(token)}`;
};
