import api from './client';

export const getCalibrationOverview = () => api.get('/calibration/overview');
export const getCalibrationRecords = (params) => api.get('/calibration/records', { params });
export const recordCalibration = (data) => api.post('/calibration/records', data);

export const getMyTasks = () => api.get('/technicians/my-tasks');
export const getTechnicianWorkload = () => api.get('/technicians/workload');
