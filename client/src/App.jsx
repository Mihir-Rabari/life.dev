import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Hackathons from './pages/Hackathons';
import HackathonForm from './pages/HackathonForm';
import HackathonDetail from './pages/HackathonDetail';
import Leaves from './pages/Leaves';
import LeaveForm from './pages/LeaveForm';
import College from './pages/College';
import SubjectDetail from './pages/SubjectDetail';
import Todos from './pages/Todos';
import Expenses from './pages/Expenses';
import SleepTracker from './pages/SleepTracker';
import Focus from './pages/Focus';
import CalendarPage from './pages/CalendarPage';

import './index.css';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/hackathons" element={<Hackathons />} />
              <Route path="/hackathons/new" element={<HackathonForm />} />
              <Route path="/hackathons/:id" element={<HackathonForm />} />
              <Route path="/hackathons/:id/view" element={<HackathonDetail />} />
              <Route path="/leaves" element={<Leaves />} />
              <Route path="/leaves/new" element={<LeaveForm />} />
              <Route path="/leaves/:id" element={<LeaveForm />} />
              <Route path="/college" element={<College />} />
              <Route path="/college/subjects/:id" element={<SubjectDetail />} />
              <Route path="/todos" element={<Todos />} />
              <Route path="/expenses" element={<Expenses />} />
              <Route path="/sleep" element={<SleepTracker />} />
              <Route path="/focus" element={<Focus />} />
              <Route path="/calendar" element={<CalendarPage />} />
            </Route>
          </Route>

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" />
    </AuthProvider>
  );
}
