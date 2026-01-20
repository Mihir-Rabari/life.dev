import api from './api';

export const hackathonService = {
    getAll: () => api.get('/hackathons'),
    getById: (id) => api.get(`/hackathons/${id}`),
    create: (data) => api.post('/hackathons', data),
    update: (id, data) => api.put(`/hackathons/${id}`, data),
    delete: (id) => api.delete(`/hackathons/${id}`)
};

export const leaveService = {
    getAll: () => api.get('/leaves'),
    getById: (id) => api.get(`/leaves/${id}`),
    getStats: () => api.get('/leaves/stats'),
    create: (data) => api.post('/leaves', data),
    update: (id, data) => api.put(`/leaves/${id}`, data),
    delete: (id) => api.delete(`/leaves/${id}`)
};

export const collegeService = {
    getSubjects: () => api.get('/college/subjects'),
    createSubject: (data) => api.post('/college/subjects', data),
    updateSubject: (id, data) => api.put(`/college/subjects/${id}`, data),
    deleteSubject: (id) => api.delete(`/college/subjects/${id}`),
    getAttendance: (params) => api.get('/college/attendance', { params }),
    getAttendanceStats: () => api.get('/college/attendance/stats'),
    getAttendanceCalendar: (year, month) => api.get('/college/attendance/calendar', { params: { year, month } }),
    markAttendance: (data) => api.post('/college/attendance', data),
    updateAttendance: (id, data) => api.put(`/college/attendance/${id}`, data),
    deleteAttendance: (id) => api.delete(`/college/attendance/${id}`),
    bulkMarkAttendance: (records) => api.post('/college/attendance/bulk', { records }),
    bulkDeleteAttendance: (ids) => api.delete('/college/attendance/bulk', { data: { ids } }),
    getAssignments: () => api.get('/college/assignments'),
    createAssignment: (data) => api.post('/college/assignments', data),
    updateAssignment: (id, data) => api.put(`/college/assignments/${id}`, data),
    deleteAssignment: (id) => api.delete(`/college/assignments/${id}`)
};

export const todoService = {
    getAll: (params) => api.get('/todos', { params }),
    getStats: () => api.get('/todos/stats'),
    create: (data) => api.post('/todos', data),
    update: (id, data) => api.put(`/todos/${id}`, data),
    updateStatus: (id, status) => api.patch(`/todos/${id}/status`, { status }),
    delete: (id) => api.delete(`/todos/${id}`)
};

export const expenseService = {
    getAll: () => api.get('/expenses'),
    getAnalytics: () => api.get('/expenses/analytics'),
    create: (data) => api.post('/expenses', data),
    delete: (id) => api.delete(`/expenses/${id}`)
};

export const hourlogService = {
    getAll: () => api.get('/hourlogs'),
    getAnalytics: () => api.get('/hourlogs/analytics'),
    create: (data) => api.post('/hourlogs', data),
    delete: (id) => api.delete(`/hourlogs/${id}`)
};

export const focusService = {
    getAll: () => api.get('/focus'),
    getStats: () => api.get('/focus/stats'),
    create: (data) => api.post('/focus', data),
    delete: (id) => api.delete(`/focus/${id}`)
};

export const sleepService = {
    getAll: () => api.get('/sleep'),
    getAnalytics: () => api.get('/sleep/analytics'),
    create: (data) => api.post('/sleep', data),
    update: (id, data) => api.put(`/sleep/${id}`, data),
    delete: (id) => api.delete(`/sleep/${id}`)
};
