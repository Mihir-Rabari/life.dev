import { useState, useEffect } from 'react';
import { hourlogService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const categoryConfig = {
    work: { icon: '💼', color: 'border-info-500', badge: 'badge-info' },
    study: { icon: '📚', color: 'border-success-500', badge: 'badge-success' },
    project: { icon: '🚀', color: 'border-primary-500', badge: 'badge-primary' },
    learning: { icon: '🎓', color: 'border-warning-500', badge: 'badge-warning' },
    other: { icon: '📋', color: 'border-slate-400', badge: 'badge-neutral' }
};

export default function HourLogs() {
    const [logs, setLogs] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({ activity: '', category: 'work', date: '', startTime: '', endTime: '' });

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [logRes, anaRes] = await Promise.all([hourlogService.getAll(), hourlogService.getAnalytics()]);
            setLogs(logRes.data.data);
            setAnalytics(anaRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const startDateTime = new Date(`${formData.date}T${formData.startTime}`);
            const endDateTime = new Date(`${formData.date}T${formData.endTime}`);
            const duration = Math.round((endDateTime - startDateTime) / (1000 * 60));

            const payload = {
                activity: formData.activity,
                category: formData.category,
                date: formData.date,
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                duration: duration
            };
            await hourlogService.create(payload);
            toast.success('Logged');
            setShowDialog(false);
            setFormData({ activity: '', category: 'work', date: '', startTime: '', endTime: '' });
            fetchData();
        } catch (error) { toast.error('Failed'); }
    };

    const formatMinutes = (m) => {
        const hours = Math.floor(m / 60);
        const mins = m % 60;
        if (hours === 0) return `${mins}m`;
        if (mins === 0) return `${hours}h`;
        return `${hours}h ${mins}m`;
    };

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">Hour Logger</h1>
                    <p className="section-subtitle">Track your time spent on activities</p>
                </div>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">
                    <span>+</span> Log Hours
                </button>
            </div>

            {/* Analytics Stats */}
            {analytics && (
                <div className="card bg-gradient-to-r from-primary-600 to-primary-500 text-white border-0">
                    <div className="grid grid-cols-3 gap-6">
                        <div className="text-center">
                            <p className="text-4xl font-bold">{formatMinutes(analytics.today || 0)}</p>
                            <p className="text-sm text-primary-100 mt-1">Today</p>
                        </div>
                        <div className="text-center border-x border-white/20">
                            <p className="text-4xl font-bold">{formatMinutes(analytics.thisWeek || 0)}</p>
                            <p className="text-sm text-primary-100 mt-1">This Week</p>
                        </div>
                        <div className="text-center">
                            <p className="text-4xl font-bold">{formatMinutes(analytics.thisMonth || 0)}</p>
                            <p className="text-sm text-primary-100 mt-1">This Month</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Log List */}
            {logs.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <span className="text-6xl mb-4 block">⏱️</span>
                        <p className="empty-state-title">No hours logged</p>
                        <p className="empty-state-text">Start tracking your time to see insights.</p>
                        <button onClick={() => setShowDialog(true)} className="btn btn-primary">Log Hours</button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3">
                    {logs.map(l => {
                        const cat = categoryConfig[l.category] || categoryConfig.other;
                        return (
                            <div key={l._id} className={`card card-hover card-bordered ${cat.color}`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <span className="text-3xl">{cat.icon}</span>
                                        <div>
                                            <p className="font-semibold text-slate-800">{l.activity}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={`badge ${cat.badge} capitalize`}>{l.category}</span>
                                                <span className="text-sm text-slate-400">📅 {format(new Date(l.date), 'MMM dd, yyyy')}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-bold text-primary-600">{formatMinutes(l.duration || 0)}</p>
                                        <p className="text-xs text-slate-400">
                                            {format(new Date(l.startTime), 'HH:mm')} - {format(new Date(l.endTime), 'HH:mm')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Log Hours Dialog */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(false); }}>
                    <form onSubmit={handleSubmit} className="dialog-content">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800">⏱️ Log Hours</h2>
                            <p className="text-sm text-slate-500 mt-1">Record time spent on an activity</p>
                        </div>
                        <div className="dialog-body space-y-4">
                            <div>
                                <label className="label">Activity *</label>
                                <input className="input" placeholder="What did you work on?" value={formData.activity} onChange={(e) => setFormData({ ...formData, activity: e.target.value })} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Category</label>
                                    <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                        {Object.entries(categoryConfig).map(([key, { icon }]) => (
                                            <option key={key} value={key}>{icon} {key}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Date *</label>
                                    <input type="date" className="input" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Start Time *</label>
                                    <input type="time" className="input" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="label">End Time *</label>
                                    <input type="time" className="input" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} required />
                                </div>
                            </div>
                        </div>
                        <div className="dialog-footer">
                            <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Log Hours</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
