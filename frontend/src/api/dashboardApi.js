import api from './client';

export const getResearcherDashboard = () => api.get('/dashboard/researcher');
export const getManagerDashboard = () => api.get('/dashboard/manager');
export const getInstitutionDashboard = () => api.get('/dashboard/institution');
