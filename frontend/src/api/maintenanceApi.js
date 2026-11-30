import api from './client';

export const submitMaintenanceRequest = (data) => api.post('/maintenance/requests', data);
export const getMyMaintenanceRequests = (params) => api.get('/maintenance/requests/my', { params });
export const getMaintenanceQueue = (params) => api.get('/maintenance/requests/queue', { params });
export const getMaintenanceRequestById = (id) => api.get(`/maintenance/requests/${id}`);
export const approveMaintenanceRequest = (id, data) => api.put(`/maintenance/requests/${id}/approve`, data);
export const rejectMaintenanceRequest = (id, data) => api.put(`/maintenance/requests/${id}/reject`, data);

export const getWorkOrders = (params) => api.get('/work-orders', { params });
export const getWorkOrder = (id) => api.get(`/work-orders/${id}`);
export const createWorkOrder = (data) => api.post('/work-orders', data);
export const getStartPreview = (id) => api.get(`/work-orders/${id}/start-preview`);
export const startWorkOrder = (id) => api.put(`/work-orders/${id}/start`);
export const assignTechnician = (id, data) => api.put(`/work-orders/${id}/assign`, data);
export const extendWorkOrder = (id, data) => api.put(`/work-orders/${id}/extend`, data);
export const completeWorkOrder = (id, data) => api.put(`/work-orders/${id}/complete`, data);
export const cancelWorkOrder = (id, data) => api.put(`/work-orders/${id}/cancel`, data);
export const addWorkOrderLog = (id, data) => api.post(`/work-orders/${id}/logs`, data);

export const getPreventiveSchedules = (params) => api.get('/maintenance/schedules', { params });
export const createPreventiveSchedule = (data) => api.post('/maintenance/schedules', data);
export const updatePreventiveSchedule = (id, data) => api.put(`/maintenance/schedules/${id}`, data);
export const deletePreventiveSchedule = (id) => api.delete(`/maintenance/schedules/${id}`);

export const getDowntimeSummary = (params) => api.get('/maintenance/downtime-summary', { params });
