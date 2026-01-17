import axios from 'axios';

const API = axios.create({
    baseURL: '/api'
});

// Leave API endpoints
export const leaveService = {
    // Get all leaves
    getAll: (params) => API.get('/leaves', { params }),

    // Get single leave
    getById: (id) => API.get(`/leaves/${id}`),

    // Get statistics
    getStats: () => API.get('/leaves/stats'),

    // Create leave (manual only)
    create: (data) => API.post('/leaves', data),

    // Update leave
    update: (id, data) => API.put(`/leaves/${id}`, data),

    // Delete leave (manual only)
    delete: (id) => API.delete(`/leaves/${id}`)
};
