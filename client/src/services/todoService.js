import axios from 'axios';

const API = axios.create({
    baseURL: '/api'
});

// Todo API endpoints
export const todoService = {
    // Get all todos
    getAll: (params) => API.get('/todos', { params }),

    // Get statistics
    getStats: () => API.get('/todos/stats'),

    // Get single todo
    getById: (id) => API.get(`/todos/${id}`),

    // Create todo
    create: (data) => API.post('/todos', data),

    // Update todo
    update: (id, data) => API.put(`/todos/${id}`, data),

    // Update status only (for drag-drop)
    updateStatus: (id, status) => API.patch(`/todos/${id}/status`, { status }),

    // Delete todo
    delete: (id) => API.delete(`/todos/${id}`)
};
