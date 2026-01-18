import { useState, useEffect } from 'react';
import { focusService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const categoryConfig = {
    study: { icon: '📚', color: 'border-success-500', badge: 'badge-success' },
    work: { icon: '💼', color: 'border-info-500', badge: 'badge-info' },
    hackathon: { icon: '🏆', color: 'border-primary-500', badge: 'badge-primary' },
    other: { icon: '📋', color: 'border-slate-400', badge: 'badge-neutral' }
};

export default function Focus() {
    const [sessions, setSessions] = useState([]);
    const [stats, setStats] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({ activity: '', category: 'study', startTime: '', endTime: '', focusQuality: 3, distractions: 0 });

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [sesRes, statRes] = await Promise.all([focusService.getAll(), focusService.getStats()]);
            setSessions(sesRes.data.data);
            setStats(statRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                activity: formData.activity,
                category: formData.category,
                startTime: new Date(formData.startTime).toISOString(),
                endTime: new Date(formData.endTime).toISOString(),
                focusQuality: formData.focusQuality,
                distractionsCount: formData.distractions
            };
            await focusService.create(payload);
            toast.success('Session logged');
            setShowDialog(false);
            setFormData({ activity: '', category: 'study', startTime: '', endTime: '', focusQuality: 3, distractions: 0 });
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

    const renderStars = (count) => {
        return Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={i < count ? 'text-warning-500' : 'text-slate-200'}>★</span>
        ));
    };

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">Focus Tracker</h1>
                    <p className="section-subtitle">Monitor your focus sessions and productivity</p>
                </div>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">
                    <span>+</span> Log Session
                </button>
            </div>

            {/* Stats */}
            {stats && (
                <div className="grid grid-cols-4 gap-4">
                    <div className="stat-card border-primary-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">⏱️</span>
                            <div>
                                <p className="stat-value text-primary-600">{formatMinutes(stats.today?.totalMinutes || 0)}</p>
                                <p className="stat-label">Focus Today</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-info-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">📊</span>
                            <div>
                                <p className="stat-value text-info-600">{formatMinutes(stats.thisWeek?.totalMinutes || 0)}</p>
                                <p className="stat-label">This Week</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-success-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">🎯</span>
                            <div>
                                <p className="stat-value text-success-600">{stats.today?.sessionCount || 0}</p>
                                <p className="stat-label">Sessions Today</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-warning-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">⭐</span>
                            <div>
                                <p className="stat-value text-warning-600 flex">{renderStars(Math.round(stats.today?.avgQuality || 0))}</p>
                                <p className="stat-label">Avg Quality</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Session List */}
            {sessions.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <span className="text-6xl mb-4 block">🎯</span>
                        <p className="empty-state-title">No focus sessions</p>
                        <p className="empty-state-text">Start tracking your focus sessions to improve productivity.</p>
                        <button onClick={() => setShowDialog(true)} className="btn btn-primary">Log Session</button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3">
                    {sessions.map(s => {
                        const cat = categoryConfig[s.category] || categoryConfig.other;
                        return (
                            <div key={s._id} className={`card card-hover card-bordered ${cat.color}`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <span className="text-3xl">{cat.icon}</span>
                                        <div>
                                            <p className="font-semibold text-slate-800">{s.activity}</p>
                                            <div className="flex items-center gap-3 mt-1">
                                                <span className={`badge ${cat.badge} capitalize`}>{s.category}</span>
                                                <span className="text-lg">{renderStars(s.focusQuality || 0)}</span>
                                                {s.distractionsCount > 0 && (
                                                    <span className="badge badge-warning">😵 {s.distractionsCount} distractions</span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-400 mt-1">
                                                📅 {format(new Date(s.startTime), 'MMM dd')} • {format(new Date(s.startTime), 'HH:mm')} - {format(new Date(s.endTime), 'HH:mm')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-bold text-primary-600">{formatMinutes(s.duration || 0)}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Log Session Dialog */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(false); }}>
                    <form onSubmit={handleSubmit} className="dialog-content">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800">🎯 Log Focus Session</h2>
                            <p className="text-sm text-slate-500 mt-1">Record your focused work time</p>
                        </div>
                        <div className="dialog-body space-y-4">
                            <div>
                                <label className="label">Activity *</label>
                                <input className="input" placeholder="What did you focus on?" value={formData.activity} onChange={(e) => setFormData({ ...formData, activity: e.target.value })} required />
                            </div>
                            <div>
                                <label className="label">Category</label>
                                <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                    {Object.entries(categoryConfig).map(([key, { icon }]) => (
                                        <option key={key} value={key}>{icon} {key}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Start Time *</label>
                                    <input type="datetime-local" className="input" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="label">End Time *</label>
                                    <input type="datetime-local" className="input" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} required />
                                </div>
                            </div>
                            <div>
                                <label className="label">Focus Quality</label>
                                <div className="flex gap-2">
                                    {[1, 2, 3, 4, 5].map(q => (
                                        <button
                                            key={q}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, focusQuality: q })}
                                            className={`flex-1 py-3 rounded-xl text-2xl transition-all ${formData.focusQuality >= q
                                                    ? 'bg-warning-100 text-warning-500'
                                                    : 'bg-slate-50 text-slate-300 hover:bg-slate-100'
                                                }`}
                                        >
                                            ★
                                        </button>
                                    ))}
                                </div>
                                <p className="helper-text">Rate your focus from 1 (poor) to 5 (excellent)</p>
                            </div>
                            <div>
                                <label className="label">Distractions</label>
                                <input type="number" min="0" className="input" placeholder="0" value={formData.distractions} onChange={(e) => setFormData({ ...formData, distractions: parseInt(e.target.value) || 0 })} />
                                <p className="helper-text">How many times were you distracted?</p>
                            </div>
                        </div>
                        <div className="dialog-footer">
                            <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Log Session</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
