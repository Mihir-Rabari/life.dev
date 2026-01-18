import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const statusConfig = {
    interested: { badge: 'badge-neutral', icon: '👀' },
    registered: { badge: 'badge-info', icon: '📝' },
    submitted: { badge: 'badge-primary', icon: '📤' },
    shortlisted: { badge: 'badge-warning', icon: '⭐' },
    finalist: { badge: 'badge-primary', icon: '🔥' },
    winner: { badge: 'badge-success', icon: '🏆' },
    participant: { badge: 'badge-info', icon: '✅' },
    rejected: { badge: 'badge-danger', icon: '❌' },
    withdrawn: { badge: 'badge-neutral', icon: '↩️' }
};

export default function Hackathons() {
    const [hackathons, setHackathons] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHackathons();
    }, []);

    const fetchHackathons = async () => {
        try {
            const res = await hackathonService.getAll();
            setHackathons(res.data.data);
        } catch (error) {
            toast.error('Failed to fetch hackathons');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this hackathon?')) return;
        try {
            await hackathonService.delete(id);
            toast.success('Hackathon deleted');
            fetchHackathons();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton-title w-48"></div>
                <div className="grid gap-4">
                    {[1, 2, 3].map(i => <div key={i} className="skeleton-card"></div>)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">Hackathons</h1>
                    <p className="section-subtitle">Track your hackathon journey and achievements</p>
                </div>
                <Link to="/hackathons/new" className="btn btn-primary">
                    <span>+</span> Add Hackathon
                </Link>
            </div>

            {hackathons.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <span className="text-6xl mb-4 block">🏆</span>
                        <p className="empty-state-title">No hackathons yet</p>
                        <p className="empty-state-text">Start tracking your hackathon journey by adding your first entry.</p>
                        <Link to="/hackathons/new" className="btn btn-primary">Add your first hackathon</Link>
                    </div>
                </div>
            ) : (
                <div className="grid gap-4">
                    {hackathons.map((h) => {
                        const config = statusConfig[h.status] || statusConfig.interested;
                        return (
                            <div key={h._id} className="card card-hover group">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className="text-2xl">{config.icon}</span>
                                            <div>
                                                <h3 className="font-semibold text-lg text-slate-800 group-hover:text-primary-600 transition-colors">
                                                    {h.name}
                                                </h3>
                                                <p className="text-slate-500 text-sm">{h.organizer}</p>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3 mt-3">
                                            <span className={`badge ${config.badge} capitalize`}>
                                                {h.status}
                                            </span>
                                            <span className="text-sm text-slate-400 flex items-center gap-1">
                                                📅 {format(new Date(h.startDate), 'MMM dd')} - {format(new Date(h.endDate), 'MMM dd, yyyy')}
                                            </span>
                                            {h.teamName && (
                                                <span className="text-sm text-slate-400 flex items-center gap-1">
                                                    👥 {h.teamName}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Link to={`/hackathons/${h._id}`} className="btn btn-secondary btn-sm">
                                            ✏️ Edit
                                        </Link>
                                        <button onClick={() => handleDelete(h._id)} className="btn btn-danger btn-sm">
                                            🗑️
                                        </button>
                                    </div>
                                </div>

                                {/* Key Dates Preview */}
                                {h.keyDates && h.keyDates.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-slate-100">
                                        <p className="text-xs font-medium text-slate-500 mb-2">📌 Upcoming Dates</p>
                                        <div className="flex flex-wrap gap-2">
                                            {h.keyDates.slice(0, 3).map((date, i) => (
                                                <span key={i} className="text-xs px-2 py-1 bg-slate-50 rounded-md text-slate-600">
                                                    {date.title}: {format(new Date(date.date), 'MMM dd')}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
