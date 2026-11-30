import api from './client';

export const getMyCosts = (params) => api.get('/billing/my-costs', { params });
export const getCharges = (params) => api.get('/billing/charges', { params });
export const getCostOverview = (params) => api.get('/billing/cost-overview', { params });

export const getBudgets = (params) => api.get('/billing/budgets', { params });
export const saveBudget = (data) => api.post('/billing/budgets', data);

export const generateDraftInvoice = (data) => api.post('/billing/invoices/generate-draft', data);
export const getInvoices = (params) => api.get('/billing/invoices', { params });
export const getInvoice = (id) => api.get(`/billing/invoices/${id}`);
export const issueInvoice = (id) => api.put(`/billing/invoices/${id}/issue`);
export const payInvoice = (id) => api.put(`/billing/invoices/${id}/pay`);
export const cancelInvoice = (id) => api.put(`/billing/invoices/${id}/cancel`);
export const downloadInvoicePdf = (id) => api.get(`/billing/invoices/${id}/pdf`, { responseType: 'blob' });
