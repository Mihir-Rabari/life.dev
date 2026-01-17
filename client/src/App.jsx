import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import getTheme from './theme';
import { useState } from 'react';
import Layout from './components/Layout/Layout';

// Pages (will be created)
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import Dashboard from './pages/Dashboard';
import HackathonsList from './pages/Hackathons/HackathonsList';
import HackathonForm from './pages/Hackathons/HackathonForm';
import LeavesList from './pages/Leaves/LeavesList';
import LeaveForm from './pages/Leaves/LeaveForm';
import CollegeTracker from './pages/College';
import TodoKanban from './pages/Todos/TodoKanban';
import ExpenseTracker from './pages/Expenses';
import HourLogger from './pages/HourLogs';
import FocusTracker from './pages/Focus';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <div>Loading...</div>;
    }

    return isAuthenticated ? children : <Navigate to="/login" />;
};

// Public Route (redirect to dashboard if already logged in)
const PublicRoute = ({ children }) => {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return <div>Loading...</div>;
    }

    return !isAuthenticated ? children : <Navigate to="/dashboard" />;
};

function AppContent() {
    const { user } = useAuth();
    const [mode, setMode] = useState(user?.preferences?.theme || 'light');
    const theme = getTheme(mode);

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <Router>
                <Routes>
                    {/* Public Routes */}
                    <Route path="/login" element={
                        <PublicRoute>
                            <Login />
                        </PublicRoute>
                    } />
                    <Route path="/register" element={
                        <PublicRoute>
                            <Register />
                        </PublicRoute>
                    } />

                    {/* Protected Routes */}
                    <Route path="/dashboard" element={
                        <ProtectedRoute>
                            <Layout><Dashboard /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/hackathons" element={
                        <ProtectedRoute>
                            <Layout><HackathonsList /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/hackathons/new" element={
                        <ProtectedRoute>
                            <Layout><HackathonForm /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/hackathons/:id/edit" element={
                        <ProtectedRoute>
                            <Layout><HackathonForm /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/leaves" element={
                        <ProtectedRoute>
                            <Layout><LeavesList /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/leaves/new" element={
                        <ProtectedRoute>
                            <Layout><LeaveForm /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/leaves/:id/edit" element={
                        <ProtectedRoute>
                            <Layout><LeaveForm /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/college" element={
                        <ProtectedRoute>
                            <Layout><CollegeTracker /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/todos" element={
                        <ProtectedRoute>
                            <Layout><TodoKanban /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/expenses" element={
                        <ProtectedRoute>
                            <Layout><ExpenseTracker /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/hourlogs" element={
                        <ProtectedRoute>
                            <Layout><HourLogger /></Layout>
                        </ProtectedRoute>
                    } />
                    <Route path="/focus" element={
                        <ProtectedRoute>
                            <Layout><FocusTracker /></Layout>
                        </ProtectedRoute>
                    } />

                    {/* Default redirect */}
                    <Route path="/" element={<Navigate to="/dashboard" />} />
                </Routes>
            </Router>
            <ToastContainer position="bottom-right" theme={mode} />
        </ThemeProvider>
    );
}

function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

export default App;
