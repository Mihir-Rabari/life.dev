import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService, todoService, collegeService } from '../services/dataServices';
import { format } from 'date-fns';

export default function Dashboard() {
    const [stats, setStats] = useState({
        hackathons: [],
        todos: { total: 0, inProgress: 0, overdue: 0, completedToday: 0 },
        attendance: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [hackRes, todoRes, attendanceRes] = await Promise.all([
                hackathonService.getAll(),
                todoService.getStats(),
                collegeService.getAttendanceStats()
            ]);
            setStats({
                hackathons: hackRes.data.data.slice(0, 3),
                todos: todoRes.data.data,
                attendance: attendanceRes.data.data || []
            });
        } catch (error) {
            console.error('Error fetching dashboard data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton-title w-48"></div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-card"></div>)}
                </div>
            </div>
        );
    }

    const statCards = [
        { label: 'Active Todos', value: stats.todos.total, color: 'border-primary-500', icon: '📋', trend: '+2 this week', trendUp: true },
        { label: 'In Progress', value: stats.todos.inProgress, color: 'border-info-500', icon: '🔄', trend: null },
        { label: 'Overdue', value: stats.todos.overdue, color: 'border-danger-500', icon: '⚠️', trend: stats.todos.overdue > 0 ? 'Need attention' : null, trendUp: false },
        { label: 'Hackathons', value: stats.hackathons.length, color: 'border-success-500', icon: '🏆', trend: null },
    ];

    const quickActions = [
        { to: '/hackathons/new', label: 'Add Hackathon', icon: '🏆', color: 'bg-success-50 hover:bg-success-100 text-success-700' },
        { to: '/leaves/new', label: 'Add Leave', icon: '📅', color: 'bg-info-50 hover:bg-info-100 text-info-700' },
        { to: '/todos', label: 'Add Todo', icon: '✅', color: 'bg-primary-50 hover:bg-primary-100 text-primary-700' },
        { to: '/college', label: 'Mark Attendance', icon: '📚', color: 'bg-warning-50 hover:bg-warning-100 text-warning-800' },
        { to: '/expenses', label: 'Add Expense', icon: '💰', color: 'bg-danger-50 hover:bg-danger-100 text-danger-700' },
    ];

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">Dashboard</h1>
                    <p className="section-subtitle">Welcome back! Here's your overview.</p>
                </div>
                <p className="text-sm text-slate-500">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                {statCards.map((card, i) => (
                    <div key={i} className={`stat-card ${card.color}`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">{card.label}</p>
                                <p className="stat-value mt-1">{card.value}</p>
                                {card.trend && (
                                    <p className={`stat-trend mt-2 ${card.trendUp ? 'stat-trend-up' : 'stat-trend-down'}`}>
                                        {card.trendUp ? '↑' : '↓'} {card.trend}
                                    </p>
                                )}
                            </div>
                            <span className="text-3xl">{card.icon}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h2>
                <div className="flex flex-wrap gap-3">
                    {quickActions.map((action, i) => (
                        <Link
                            key={i}
                            to={action.to}
                            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition-all duration-200 ${action.color}`}
                        >
                            <span className="text-lg">{action.icon}</span>
                            <span>{action.label}</span>
                        </Link>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Hackathons */}
                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-800">Recent Hackathons</h2>
                        <Link to="/hackathons" className="text-primary-500 text-sm font-medium hover:underline">View all →</Link>
                    </div>
                    {stats.hackathons.length === 0 ? (
                        <div className="empty-state py-8">
                            <span className="text-5xl mb-3 block">🏆</span>
                            <p className="empty-state-title">No hackathons yet</p>
                            <p className="empty-state-text">Register for your first hackathon to track it here.</p>
                            <Link to="/hackathons/new" className="btn btn-primary btn-sm">Add Hackathon</Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {stats.hackathons.map((h) => (
                                <Link
                                    key={h._id}
                                    to={`/hackathons/${h._id}`}
                                    className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                                >
                                    <div>
                                        <p className="font-medium text-slate-800">{h.name}</p>
                                        <p className="text-sm text-slate-500">{h.organizer}</p>
                                    </div>
                                    <div className="text-right">
                                        <span className={`badge ${h.status === 'participated' ? 'badge-success' : h.status === 'shortlisted' ? 'badge-warning' : 'badge-info'}`}>
                                            {h.status}
                                        </span>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {format(new Date(h.startDate), 'MMM dd')}
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                {/* Attendance Overview */}
                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-800">Attendance Overview</h2>
                        <Link to="/college" className="text-primary-500 text-sm font-medium hover:underline">View all →</Link>
                    </div>
                    {stats.attendance.length === 0 ? (
                        <div className="empty-state py-8">
                            <span className="text-5xl mb-3 block">📚</span>
                            <p className="empty-state-title">No subjects yet</p>
                            <p className="empty-state-text">Add your subjects to track attendance.</p>
                            <Link to="/college" className="btn btn-primary btn-sm">Add Subject</Link>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            {stats.attendance.slice(0, 4).map((stat) => {
                                const meetsTarget = stat.percentage >= stat.subject.targetAttendance;
                                return (
                                    <Link
                                        key={stat.subject._id}
                                        to={`/college/subjects/${stat.subject._id}`}
                                        className="p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <p className="font-medium text-slate-800 text-sm truncate flex-1">{stat.subject.name}</p>
                                            <span className={`text-lg font-bold ${meetsTarget ? 'text-success-600' : 'text-danger-600'}`}>
                                                {stat.percentage}%
                                            </span>
                                        </div>
                                        <div className="progress-bar">
                                            <div
                                                className={`progress-fill ${meetsTarget ? 'bg-success-500' : 'bg-danger-500'}`}
                                                style={{ width: `${Math.min(stat.percentage, 100)}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-slate-400 mt-2">
                                            {stat.present}/{stat.total} classes • Target: {stat.subject.targetAttendance}%
                                        </p>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
