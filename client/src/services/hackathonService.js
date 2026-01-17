import axios from 'axios';

const API = axios.create({
    baseURL: '/api'
});

// Hackathon API endpoints
export const hackathonService = {
    // Get all hackathons
    getAll: (params) => API.get('/hackathons', { params }),

    // Get single hackathon
    getById: (id) => API.get(`/hackathons/${id}`),

    // Create hackathon
    create: (data) => API.post('/hackathons', data),

    // Update hackathon
    update: (id, data) => API.put(`/hackathons/${id}`, data),

    // Delete hackathon
    delete: (id) => API.delete(`/hackathons/${id}`),

    // Key dates
    addKeyDate: (id, data) => API.post(`/hackathons/${id}/keydates`, data),
    updateKeyDate: (id, keyDateId, data) => API.put(`/hackathons/${id}/keydates/${keyDateId}`, data),
    deleteKeyDate: (id, keyDateId) => API.delete(`/hackathons/${id}/keydates/${keyDateId}`)
};
