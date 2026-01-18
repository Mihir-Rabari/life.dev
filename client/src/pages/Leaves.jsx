import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { leaveService } from '../services/dataServices';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';

const typeConfig = {
    sick: { icon: '🤒', color: 'border-danger-500', badge: 'badge-danger' },
    casual: { icon: '🏖️', color: 'border-info-500', badge: 'badge-info' },
    hackathon: { icon: '🏆', color: 'border-primary-500', badge: 'badge-primary' },
    personal: { icon: '👤', color: 'border-slate-400', badge: 'badge-neutral' },
    other: { icon: '📋', color: 'border-slate-400', badge: 'badge-neutral' }
};

const statusConfig = {
    planned: { badge: 'badge-info', icon: '📅' },
    approved: { badge: 'badge-success', icon: '✅' },
    rejected: { badge: 'badge-danger', icon: '❌' },
    completed: { badge: 'badge-neutral', icon: '✔️' }
};

export default function Leaves() {
    const [leaves, setLeaves] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [leavesRes, statsRes] = await Promise.all([leaveService.getAll(), leaveService.getStats()]);
            setLeaves(leavesRes.data.data);
            setStats(statsRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch leaves');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, isAuto) => {
        if (isAuto) { toast.error('Cannot delete auto-generated leaves'); return; }
        if (!confirm('Delete this leave?')) return;
        try {
            await leaveService.delete(id);
            toast.success('Deleted');
            fetchData();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton-title w-32"></div>
                <div className="grid grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => <div key={i} className="skeleton h-24 rounded-2xl"></div>)}
                </div>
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
                    <h1 className="section-title">Leaves</h1>
                    <p className="section-subtitle">Track your leave history and upcoming time off</p>
                </div>
                <Link to="/leaves/new" className="btn btn-primary">
                    <span>+</span> Add Leave
                </Link>
            </div>

            {/* Stats */}
            {stats && (
                <div className="card bg-gradient-to-r from-info-600 to-info-500 text-white border-0">
                    <div className="grid grid-cols-3 gap-6">
                        <div className="text-center">
                            <p className="text-4xl font-bold">{stats.thisMonth}</p>
                            <p className="text-sm text-info-100 mt-1">This Month</p>
                        </div>
                        <div className="text-center border-x border-white/20">
                            <p className="text-4xl font-bold">{stats.thisYear}</p>
                            <p className="text-sm text-info-100 mt-1">This Year</p>
                        </div>
                        <div className="text-center">
                            <p className="text-4xl font-bold">{Object.keys(stats.breakdown || {}).length}</p>
                            <p className="text-sm text-info-100 mt-1">Types Used</p>
                        </div>
                    </div>
                </div>
            )}

            {leaves.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <span className="text-6xl mb-4 block">📅</span>
                        <p className="empty-state-title">No leaves recorded</p>
                        <p className="empty-state-text">Start tracking your time off by adding your first leave.</p>
                        <Link to="/leaves/new" className="btn btn-primary">Add Leave</Link>
                    </div>
                </div>
            ) : (
                <div className="grid gap-4">
                    {leaves.map((l) => {
                        const type = typeConfig[l.type] || typeConfig.other;
                        const status = statusConfig[l.status] || statusConfig.planned;
                        const days = differenceInDays(new Date(l.endDate), new Date(l.startDate)) + 1;

                        return (
                            <div key={l._id} className={`card card-hover card-bordered ${type.color}`}>
                                <div className="flex items-start justify-between">
                                    <div className="flex gap-4">
                                        <span className="text-3xl">{type.icon}</span>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`badge ${type.badge} capitalize`}>{l.type}</span>
                                                {l.isAutoGenerated && (
                                                    <span className="badge badge-info">🔗 Auto</span>
                                                )}
                                                <span className={`badge ${status.badge}`}>
                                                    {status.icon} {l.status}
                                                </span>
                                            </div>
                                            <p className="text-slate-500 flex items-center gap-2 mt-2">
                                                <span>📅</span>
                                                {format(new Date(l.startDate), 'MMM dd')} - {format(new Date(l.endDate), 'MMM dd, yyyy')}
                                                <span className="text-slate-400">• {days} day{days > 1 ? 's' : ''}</span>
                                            </p>
                                            {l.reason && (
                                                <p className="text-sm text-slate-400 mt-2 italic">"{l.reason}"</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Link to={`/leaves/${l._id}`} className="btn btn-secondary btn-sm">
                                            ✏️ Edit
                                        </Link>
                                        {!l.isAutoGenerated && (
                                            <button onClick={() => handleDelete(l._id, l.isAutoGenerated)} className="btn btn-danger btn-sm">
                                                🗑️
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
