import axios from 'axios';

const API = axios.create({
    baseURL: '/api'
});

export const expenseService = {
    getAll: (params) => API.get('/expenses', { params }),
    getAnalytics: () => API.get('/expenses/analytics'),
    create: (data) => API.post('/expenses', data),
    update: (id, data) => API.put(`/expenses/${id}`, data),
    delete: (id) => API.delete(`/expenses/${id}`)
};

export const hourlogService = {
    getAll: (params) => API.get('/hourlogs', { params }),
    getAnalytics: () => API.get('/hourlogs/analytics'),
    create: (data) => API.post('/hourlogs', data),
    update: (id, data) => API.put(`/hourlogs/${id}`, data),
    delete: (id) => API.delete(`/hourlogs/${id}`)
};

export const focusService = {
    getAll: (params) => API.get('/focus', { params }),
    getStats: () => API.get('/focus/stats'),
    create: (data) => API.post('/focus', data),
    update: (id, data) => API.put(`/focus/${id}`, data),
    delete: (id) => API.delete(`/focus/${id}`)
};
