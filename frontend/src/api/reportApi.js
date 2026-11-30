import api from './client';

export const getReportRegistry = () => api.get('/reports/registry');
export const getReportData = (reportType, from, to) => api.get('/reports/data', { params: { reportType, from, to } });
export const exportReportPdf = (reportType, from, to) => api.get('/reports/export/pdf', { params: { reportType, from, to }, responseType: 'blob' });
export const exportReportExcel = (reportType, from, to) => api.get('/reports/export/excel', { params: { reportType, from, to }, responseType: 'blob' });
