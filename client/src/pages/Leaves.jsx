import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { leaveService } from '../services/dataServices';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import {
    Calendar, Plus, HeartPulse, Palmtree, Trophy, User, FileText,
    Clock, CheckCircle, XCircle, Check, Pencil, Trash2, Link2, Building2
} from 'lucide-react';

const typeConfig = {
    sick: { icon: HeartPulse, color: 'border-danger-500', badge: 'badge-danger', bg: 'bg-danger-50 text-danger-600' },
    casual: { icon: Palmtree, color: 'border-info-500', badge: 'badge-info', bg: 'bg-info-50 text-info-600' },
    hackathon: { icon: Trophy, color: 'border-primary-500', badge: 'badge-primary', bg: 'bg-primary-50 text-primary-600' },
    personal: { icon: User, color: 'border-slate-400', badge: 'badge-neutral', bg: 'bg-slate-100 text-slate-600' },
    holiday: { icon: Building2, color: 'border-success-500', badge: 'badge-success', bg: 'bg-success-50 text-success-600' },
    other: { icon: FileText, color: 'border-slate-400', badge: 'badge-neutral', bg: 'bg-slate-100 text-slate-600' }
};

const statusConfig = {
    planned: { badge: 'badge-info', icon: Clock },
    approved: { badge: 'badge-success', icon: CheckCircle },
    rejected: { badge: 'badge-danger', icon: XCircle },
    completed: { badge: 'badge-neutral', icon: Check }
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
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-24 rounded-2xl"></div>)}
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
                    <h1 className="section-title flex items-center gap-2">
                        <Calendar className="w-7 h-7 text-primary-500" />
                        Leaves
                    </h1>
                    <p className="section-subtitle">Track your leave history and upcoming time off</p>
                </div>
                <Link to="/leaves/new" className="btn btn-primary">
                    <Plus className="w-4 h-4" /> Add Leave
                </Link>
            </div>

            {/* Stats */}
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="stat-card border-info-500">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-info-50">
                                <Calendar className="w-5 h-5 text-info-600" />
                            </div>
                            <div>
                                <p className="stat-value text-info-600">{stats.thisMonth || 0}</p>
                                <p className="stat-label">This Month</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-primary-500">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-primary-50">
                                <Calendar className="w-5 h-5 text-primary-600" />
                            </div>
                            <div>
                                <p className="stat-value text-primary-600">{stats.thisYear || 0}</p>
                                <p className="stat-label">This Year</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-success-500">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-success-50">
                                <CheckCircle className="w-5 h-5 text-success-600" />
                            </div>
                            <div>
                                <p className="stat-value text-success-600">{stats.breakdown?.approved || 0}</p>
                                <p className="stat-label">Approved</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-warning-500">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-warning-50">
                                <Clock className="w-5 h-5 text-warning-600" />
                            </div>
                            <div>
                                <p className="stat-value text-warning-600">{stats.breakdown?.planned || 0}</p>
                                <p className="stat-label">Planned</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {leaves.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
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
                        const TypeIcon = type.icon;
                        const StatusIcon = status.icon;
                        const days = differenceInDays(new Date(l.endDate), new Date(l.startDate)) + 1;

                        return (
                            <div key={l._id} className={`card card-hover card-bordered ${type.color}`}>
                                <div className="flex items-start justify-between">
                                    <div className="flex gap-4">
                                        <div className={`p-3 rounded-xl ${type.bg}`}>
                                            <TypeIcon className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`badge ${type.badge} capitalize`}>{l.type}</span>
                                                {l.isAutoGenerated && (
                                                    <span className="badge badge-info flex items-center gap-1">
                                                        <Link2 className="w-3 h-3" /> Auto
                                                    </span>
                                                )}
                                                <span className={`badge ${status.badge} flex items-center gap-1`}>
                                                    <StatusIcon className="w-3 h-3" /> {l.status}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-2 text-slate-500">
                                                <Calendar className="w-4 h-4" />
                                                <span>{format(new Date(l.startDate), 'MMM dd')} - {format(new Date(l.endDate), 'MMM dd, yyyy')}</span>
                                                <span className="text-slate-400">• {days} day{days > 1 ? 's' : ''}</span>
                                            </div>
                                            {l.reason && (
                                                <p className="text-sm text-slate-400 mt-2 italic">"{l.reason}"</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Link to={`/leaves/${l._id}`} className="btn btn-secondary btn-sm">
                                            <Pencil className="w-3 h-3" /> Edit
                                        </Link>
                                        {!l.isAutoGenerated && (
                                            <button onClick={() => handleDelete(l._id, l.isAutoGenerated)} className="btn btn-danger btn-sm">
                                                <Trash2 className="w-3 h-3" />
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
