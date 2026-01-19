import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import {
    Trophy, Eye, FileEdit, Send, Star, Flame, CheckCircle, XCircle,
    LogOut, Plus, Calendar, Users, Trash2, Pencil, Search, Filter,
    CheckSquare, Square
} from 'lucide-react';

const statusConfig = {
    interested: { badge: 'badge-neutral', icon: Eye, color: 'text-slate-500' },
    registered: { badge: 'badge-info', icon: FileEdit, color: 'text-info-500' },
    submitted: { badge: 'badge-primary', icon: Send, color: 'text-primary-500' },
    shortlisted: { badge: 'badge-warning', icon: Star, color: 'text-warning-500' },
    finalist: { badge: 'badge-primary', icon: Flame, color: 'text-primary-500' },
    winner: { badge: 'badge-success', icon: Trophy, color: 'text-success-500' },
    participant: { badge: 'badge-info', icon: CheckCircle, color: 'text-info-500' },
    rejected: { badge: 'badge-danger', icon: XCircle, color: 'text-danger-500' },
    withdrawn: { badge: 'badge-neutral', icon: LogOut, color: 'text-slate-500' }
};

export default function Hackathons() {
    const [hackathons, setHackathons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedIds, setSelectedIds] = useState([]);
    const [showFilters, setShowFilters] = useState(false);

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

    const handleDelete = async (id, e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!confirm('Delete this hackathon?')) return;
        try {
            await hackathonService.delete(id);
            toast.success('Hackathon deleted');
            setSelectedIds(prev => prev.filter(i => i !== id));
            fetchHackathons();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        if (!confirm(`Delete ${selectedIds.length} hackathons?`)) return;
        try {
            await Promise.all(selectedIds.map(id => hackathonService.delete(id)));
            toast.success(`Deleted ${selectedIds.length} hackathons`);
            setSelectedIds([]);
            fetchHackathons();
        } catch (error) {
            toast.error('Failed to delete some hackathons');
        }
    };

    const toggleSelect = (id, e) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const selectAll = () => {
        if (selectedIds.length === filteredHackathons.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(filteredHackathons.map(h => h._id));
        }
    };

    // Filter hackathons
    const filteredHackathons = hackathons.filter(h => {
        const matchesSearch = h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            h.organizer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            h.teamName?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' || h.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton-title w-48"></div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map(i => <div key={i} className="skeleton-card"></div>)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title flex items-center gap-2">
                        <Trophy className="w-7 h-7 text-primary-500" />
                        Hackathons
                    </h1>
                    <p className="section-subtitle">Track your hackathon journey and achievements</p>
                </div>
                <Link to="/hackathons/new" className="btn btn-primary">
                    <Plus className="w-4 h-4" /> Add Hackathon
                </Link>
            </div>

            {/* Search & Filters */}
            <div className="card">
                <div className="flex flex-col md:flex-row gap-4">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search hackathons..."
                            className="input pl-10 w-full"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-slate-400" />
                        <select
                            className="input"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="all">All Status</option>
                            {Object.keys(statusConfig).map(status => (
                                <option key={status} value={status} className="capitalize">
                                    {status}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Bulk Actions */}
                    {hackathons.length > 0 && (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={selectAll}
                                className="btn btn-secondary btn-sm"
                            >
                                {selectedIds.length === filteredHackathons.length ? (
                                    <><CheckSquare className="w-4 h-4" /> Deselect</>
                                ) : (
                                    <><Square className="w-4 h-4" /> Select All</>
                                )}
                            </button>
                            {selectedIds.length > 0 && (
                                <button
                                    onClick={handleBulkDelete}
                                    className="btn btn-danger btn-sm"
                                >
                                    <Trash2 className="w-4 h-4" /> Delete ({selectedIds.length})
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Results Count */}
            {searchQuery || statusFilter !== 'all' ? (
                <p className="text-sm text-slate-500">
                    Showing {filteredHackathons.length} of {hackathons.length} hackathons
                </p>
            ) : null}

            {filteredHackathons.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <Trophy className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="empty-state-title">
                            {hackathons.length === 0 ? 'No hackathons yet' : 'No matching hackathons'}
                        </p>
                        <p className="empty-state-text">
                            {hackathons.length === 0
                                ? 'Start tracking your hackathon journey by adding your first entry.'
                                : 'Try adjusting your search or filters.'}
                        </p>
                        {hackathons.length === 0 && (
                            <Link to="/hackathons/new" className="btn btn-primary">Add your first hackathon</Link>
                        )}
                    </div>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredHackathons.map((h) => {
                        const config = statusConfig[h.status] || statusConfig.interested;
                        const StatusIcon = config.icon;
                        const daysUntil = differenceInDays(new Date(h.startDate), new Date());
                        const isUpcoming = daysUntil > 0;
                        const isOngoing = daysUntil <= 0 && differenceInDays(new Date(h.endDate), new Date()) >= 0;
                        const isSelected = selectedIds.includes(h._id);

                        return (
                            <Link
                                key={h._id}
                                to={`/hackathons/${h._id}/view`}
                                className={`card card-hover group flex flex-col ${isSelected ? 'ring-2 ring-primary-500' : ''}`}
                            >
                                {/* Header */}
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={(e) => toggleSelect(h._id, e)}
                                            className={`p-1 rounded transition-colors ${isSelected
                                                    ? 'text-primary-500'
                                                    : 'text-slate-300 hover:text-slate-500'
                                                }`}
                                        >
                                            {isSelected ? (
                                                <CheckSquare className="w-5 h-5" />
                                            ) : (
                                                <Square className="w-5 h-5" />
                                            )}
                                        </button>
                                        <div className={`p-2 rounded-xl bg-slate-100 ${config.color}`}>
                                            <StatusIcon className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <span className={`badge ${config.badge} capitalize`}>
                                        {h.status}
                                    </span>
                                </div>

                                {/* Content */}
                                <h3 className="font-semibold text-lg text-slate-800 group-hover:text-primary-600 transition-colors mb-1">
                                    {h.name}
                                </h3>
                                {h.organizer && (
                                    <p className="text-slate-500 text-sm mb-3">{h.organizer}</p>
                                )}

                                {/* Meta Info */}
                                <div className="flex-1 space-y-2 text-sm text-slate-500">
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4" />
                                        <span>{format(new Date(h.startDate), 'MMM dd')} - {format(new Date(h.endDate), 'MMM dd, yyyy')}</span>
                                    </div>
                                    {h.teamName && (
                                        <div className="flex items-center gap-2">
                                            <Users className="w-4 h-4" />
                                            <span>{h.teamName}</span>
                                        </div>
                                    )}
                                    {h.prizePool && (
                                        <div className="flex items-center gap-2">
                                            <Trophy className="w-4 h-4" />
                                            <span>{h.prizePool}</span>
                                        </div>
                                    )}
                                </div>

                                {/* Status Badge */}
                                {isUpcoming && (
                                    <div className="mt-3 pt-3 border-t border-slate-100">
                                        <span className="text-xs font-medium text-info-600 bg-info-50 px-2 py-1 rounded-md">
                                            Starts in {daysUntil} days
                                        </span>
                                    </div>
                                )}
                                {isOngoing && (
                                    <div className="mt-3 pt-3 border-t border-slate-100">
                                        <span className="text-xs font-medium text-success-600 bg-success-50 px-2 py-1 rounded-md">
                                            Ongoing
                                        </span>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
                                    <Link
                                        to={`/hackathons/${h._id}`}
                                        className="btn btn-secondary btn-sm flex-1"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <Pencil className="w-3 h-3" /> Edit
                                    </Link>
                                    <button
                                        onClick={(e) => handleDelete(h._id, e)}
                                        className="btn btn-danger btn-sm"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
