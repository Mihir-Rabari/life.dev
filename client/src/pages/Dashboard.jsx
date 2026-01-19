import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService, todoService, collegeService, expenseService, leaveService, focusService } from '../services/dataServices';
import { format, differenceInDays, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';
import {
    LayoutDashboard, Trophy, Calendar, CheckSquare, Wallet, Target,
    TrendingUp, TrendingDown, AlertTriangle, Clock, GraduationCap,
    Plus, ArrowRight, Flame, Moon, Zap
} from 'lucide-react';

export default function Dashboard() {
    const [data, setData] = useState({
        hackathons: [],
        todos: { total: 0, inProgress: 0, overdue: 0, completedToday: 0 },
        attendance: [],
        expenses: { total: 0, thisMonth: 0, breakdown: {} },
        leaves: { thisMonth: 0, thisYear: 0 },
        focus: { todayMinutes: 0, weekMinutes: 0 }
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [hackRes, todoRes, attendanceRes, expenseRes, leaveRes, focusRes] = await Promise.all([
                hackathonService.getAll(),
                todoService.getStats(),
                collegeService.getAttendanceStats(),
                expenseService.getAnalytics().catch(() => ({ data: { data: { total: 0, thisMonth: 0 } } })),
                leaveService.getStats().catch(() => ({ data: { data: { thisMonth: 0, thisYear: 0 } } })),
                focusService.getStats().catch(() => ({ data: { data: { todayMinutes: 0, weekMinutes: 0 } } }))
            ]);

            setData({
                hackathons: hackRes.data.data,
                todos: todoRes.data.data,
                attendance: attendanceRes.data.data || [],
                expenses: expenseRes.data.data || { total: 0, thisMonth: 0 },
                leaves: leaveRes.data.data || { thisMonth: 0, thisYear: 0 },
                focus: focusRes.data.data || { todayMinutes: 0, weekMinutes: 0 }
            });
        } catch (error) {
            console.error('Error fetching dashboard data');
        } finally {
            setLoading(false);
        }
    };

    // Calculate insights
    const avgAttendance = data.attendance.length > 0
        ? Math.round(data.attendance.reduce((sum, a) => sum + a.percentage, 0) / data.attendance.length)
        : 0;

    const lowAttendanceSubjects = data.attendance.filter(a => a.percentage < a.subject.targetAttendance);

    const activeHackathons = data.hackathons.filter(h => {
        const now = new Date();
        return new Date(h.startDate) <= now && new Date(h.endDate) >= now;
    });

    const upcomingHackathons = data.hackathons.filter(h => {
        const daysUntil = differenceInDays(new Date(h.startDate), new Date());
        return daysUntil > 0 && daysUntil <= 7;
    });

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton-title w-48"></div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-card"></div>)}
                </div>
            </div>
        );
    }

    const statCards = [
        {
            label: 'Active Todos',
            value: data.todos.total,
            subValue: data.todos.overdue > 0 ? `${data.todos.overdue} overdue` : null,
            color: 'border-primary-500',
            icon: CheckSquare,
            iconBg: 'bg-primary-50 text-primary-600',
            trend: data.todos.overdue > 0 ? 'down' : null
        },
        {
            label: 'Avg Attendance',
            value: `${avgAttendance}%`,
            subValue: lowAttendanceSubjects.length > 0 ? `${lowAttendanceSubjects.length} below target` : 'All on track',
            color: avgAttendance >= 75 ? 'border-success-500' : 'border-danger-500',
            icon: GraduationCap,
            iconBg: avgAttendance >= 75 ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600',
            trend: avgAttendance >= 75 ? 'up' : 'down'
        },
        {
            label: 'Hackathons',
            value: data.hackathons.length,
            subValue: activeHackathons.length > 0 ? `${activeHackathons.length} active now` : null,
            color: 'border-warning-500',
            icon: Trophy,
            iconBg: 'bg-warning-50 text-warning-600',
            trend: null
        },
        {
            label: 'This Month',
            value: `₹${data.expenses.thisMonth?.toLocaleString() || 0}`,
            subValue: 'Expenses',
            color: 'border-info-500',
            icon: Wallet,
            iconBg: 'bg-info-50 text-info-600',
            trend: null
        },
    ];

    const quickActions = [
        { to: '/hackathons/new', label: 'Hackathon', Icon: Trophy, color: 'bg-warning-50 hover:bg-warning-100 text-warning-700' },
        { to: '/leaves/new', label: 'Leave', Icon: Calendar, color: 'bg-info-50 hover:bg-info-100 text-info-700' },
        { to: '/todos', label: 'Todo', Icon: CheckSquare, color: 'bg-primary-50 hover:bg-primary-100 text-primary-700' },
        { to: '/college', label: 'Attendance', Icon: GraduationCap, color: 'bg-success-50 hover:bg-success-100 text-success-700' },
        { to: '/expenses', label: 'Expense', Icon: Wallet, color: 'bg-danger-50 hover:bg-danger-100 text-danger-700' },
    ];

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title flex items-center gap-2">
                        <LayoutDashboard className="w-7 h-7 text-primary-500" />
                        Dashboard
                    </h1>
                    <p className="section-subtitle">Welcome back! Here's your overview.</p>
                </div>
                <p className="text-sm text-slate-500">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((card, i) => (
                    <div key={i} className={`stat-card ${card.color}`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">{card.label}</p>
                                <p className="stat-value mt-1">{card.value}</p>
                                {card.subValue && (
                                    <p className={`text-xs mt-1 flex items-center gap-1 ${card.trend === 'up' ? 'text-success-600' :
                                            card.trend === 'down' ? 'text-danger-600' : 'text-slate-500'
                                        }`}>
                                        {card.trend === 'up' && <TrendingUp className="w-3 h-3" />}
                                        {card.trend === 'down' && <TrendingDown className="w-3 h-3" />}
                                        {card.subValue}
                                    </p>
                                )}
                            </div>
                            <div className={`p-2 rounded-xl ${card.iconBg}`}>
                                <card.icon className="w-5 h-5" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Insights Section */}
            {(lowAttendanceSubjects.length > 0 || upcomingHackathons.length > 0 || data.todos.overdue > 0) && (
                <div className="card bg-gradient-to-r from-slate-800 to-slate-700 text-white border-0">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-warning-400" /> Quick Insights
                    </h3>
                    <div className="space-y-3">
                        {lowAttendanceSubjects.map(sub => (
                            <div key={sub.subject._id} className="flex items-center gap-3 p-3 bg-white/10 rounded-xl">
                                <AlertTriangle className="w-5 h-5 text-warning-400" />
                                <div className="flex-1">
                                    <p className="text-sm">
                                        <span className="font-medium">{sub.subject.name}</span> is at {sub.percentage}%
                                    </p>
                                    <p className="text-white/60 text-xs">
                                        Need {Math.ceil((sub.subject.targetAttendance * (sub.total + 1) - sub.present * 100) / (100 - sub.subject.targetAttendance))} more classes to reach {sub.subject.targetAttendance}%
                                    </p>
                                </div>
                                <Link to={`/college/subjects/${sub.subject._id}`} className="text-primary-300 hover:text-primary-200">
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        ))}
                        {upcomingHackathons.map(h => (
                            <div key={h._id} className="flex items-center gap-3 p-3 bg-white/10 rounded-xl">
                                <Flame className="w-5 h-5 text-warning-400" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{h.name}</p>
                                    <p className="text-white/60 text-xs">
                                        Starts in {differenceInDays(new Date(h.startDate), new Date())} days
                                    </p>
                                </div>
                                <Link to={`/hackathons/${h._id}/view`} className="text-primary-300 hover:text-primary-200">
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        ))}
                        {data.todos.overdue > 0 && (
                            <div className="flex items-center gap-3 p-3 bg-white/10 rounded-xl">
                                <Clock className="w-5 h-5 text-danger-400" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{data.todos.overdue} overdue tasks</p>
                                    <p className="text-white/60 text-xs">Need immediate attention</p>
                                </div>
                                <Link to="/todos" className="text-primary-300 hover:text-primary-200">
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Quick Actions */}
            <div className="card">
                <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <Plus className="w-5 h-5" /> Quick Actions
                </h2>
                <div className="grid grid-cols-5 gap-3">
                    {quickActions.map((action, i) => (
                        <Link
                            key={i}
                            to={action.to}
                            className={`flex flex-col items-center gap-2 py-4 rounded-xl font-medium transition-all duration-200 ${action.color}`}
                        >
                            <action.Icon className="w-6 h-6" />
                            <span className="text-xs">{action.label}</span>
                        </Link>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Hackathons */}
                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                            <Trophy className="w-5 h-5 text-warning-500" /> Recent Hackathons
                        </h2>
                        <Link to="/hackathons" className="text-primary-500 text-sm font-medium hover:underline flex items-center gap-1">
                            View all <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                    {data.hackathons.length === 0 ? (
                        <div className="empty-state py-8">
                            <Trophy className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="empty-state-title">No hackathons yet</p>
                            <p className="empty-state-text">Register for your first hackathon to track it here.</p>
                            <Link to="/hackathons/new" className="btn btn-primary btn-sm">Add Hackathon</Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {data.hackathons.slice(0, 3).map((h) => {
                                const isActive = new Date(h.startDate) <= new Date() && new Date(h.endDate) >= new Date();
                                return (
                                    <Link
                                        key={h._id}
                                        to={`/hackathons/${h._id}/view`}
                                        className="flex items-center justify-between p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-lg ${isActive ? 'bg-success-100' : 'bg-slate-200'}`}>
                                                <Trophy className={`w-4 h-4 ${isActive ? 'text-success-600' : 'text-slate-500'}`} />
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-800">{h.name}</p>
                                                <p className="text-sm text-slate-500">{h.organizer || 'No organizer'}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className={`badge ${h.status === 'winner' ? 'badge-success' :
                                                    h.status === 'shortlisted' || h.status === 'finalist' ? 'badge-warning' :
                                                        'badge-info'
                                                } capitalize`}>
                                                {h.status}
                                            </span>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {format(new Date(h.startDate), 'MMM dd')}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Attendance Overview */}
                <div className="card">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                            <GraduationCap className="w-5 h-5 text-primary-500" /> Attendance
                        </h2>
                        <Link to="/college" className="text-primary-500 text-sm font-medium hover:underline flex items-center gap-1">
                            View all <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                    {data.attendance.length === 0 ? (
                        <div className="empty-state py-8">
                            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="empty-state-title">No subjects yet</p>
                            <p className="empty-state-text">Add your subjects to track attendance.</p>
                            <Link to="/college" className="btn btn-primary btn-sm">Add Subject</Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {data.attendance.slice(0, 4).map((stat) => {
                                const meetsTarget = stat.percentage >= stat.subject.targetAttendance;
                                return (
                                    <Link
                                        key={stat.subject._id}
                                        to={`/college/subjects/${stat.subject._id}`}
                                        className="block p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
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
