import axios from 'axios';

const API = axios.create({
    baseURL: '/api'
});

// College/Subject API endpoints
export const collegeService = {
    // Subjects
    getSubjects: () => API.get('/college/subjects'),
    createSubject: (data) => API.post('/college/subjects', data),
    updateSubject: (id, data) => API.put(`/college/subjects/${id}`, data),
    deleteSubject: (id) => API.delete(`/college/subjects/${id}`),

    // Attendance
    getAttendance: (params) => API.get('/college/attendance', { params }),
    getAttendanceStats: () => API.get('/college/attendance/stats'),
    markAttendance: (data) => API.post('/college/attendance', data),
    deleteAttendance: (id) => API.delete(`/college/attendance/${id}`),

    // Assignments
    getAssignments: (params) => API.get('/college/assignments', { params }),
    getAssignment: (id) => API.get(`/college/assignments/${id}`),
    createAssignment: (data) => API.post('/college/assignments', data),
    updateAssignment: (id, data) => API.put(`/college/assignments/${id}`, data),
    deleteAssignment: (id) => API.delete(`/college/assignments/${id}`)
};
