import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService, todoService, collegeService } from '../services/dataServices';
import { format } from 'date-fns';

export default function Dashboard() {
    const [stats, setStats] = useState({
        hackathons: [],
        todos: { total: 0, inProgress: 0, overdue: 0 },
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
        return <div className="flex items-center justify-center h-64">Loading...</div>;
    }

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="card">
                    <p className="text-sm text-gray-500">Active Todos</p>
                    <p className="text-3xl font-bold">{stats.todos.total}</p>
                </div>
                <div className="card">
                    <p className="text-sm text-gray-500">In Progress</p>
                    <p className="text-3xl font-bold text-blue-500">{stats.todos.inProgress}</p>
                </div>
                <div className="card">
                    <p className="text-sm text-gray-500">Overdue</p>
                    <p className="text-3xl font-bold text-red-500">{stats.todos.overdue}</p>
                </div>
                <div className="card">
                    <p className="text-sm text-gray-500">Hackathons</p>
                    <p className="text-3xl font-bold text-primary-500">{stats.hackathons.length}</p>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="card mb-8">
                <h2 className="font-semibold mb-4">Quick Actions</h2>
                <div className="flex flex-wrap gap-2">
                    <Link to="/hackathons/new" className="btn btn-primary">+ Hackathon</Link>
                    <Link to="/leaves/new" className="btn btn-secondary">+ Leave</Link>
                    <Link to="/todos" className="btn btn-secondary">+ Todo</Link>
                    <Link to="/college" className="btn btn-secondary">+ Attendance</Link>
                    <Link to="/expenses" className="btn btn-secondary">+ Expense</Link>
                </div>
            </div>

            {/* Recent Hackathons */}
            <div className="card mb-8">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="font-semibold">Recent Hackathons</h2>
                    <Link to="/hackathons" className="text-primary-500 text-sm">View all</Link>
                </div>
                {stats.hackathons.length === 0 ? (
                    <p className="text-gray-500 text-sm">No hackathons yet</p>
                ) : (
                    <div className="space-y-2">
                        {stats.hackathons.map((h) => (
                            <div key={h._id} className="flex justify-between items-center py-2 border-b last:border-0">
                                <span>{h.name}</span>
                                <span className="text-sm text-gray-500">
                                    {format(new Date(h.startDate), 'MMM dd')}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Attendance Overview */}
            {stats.attendance.length > 0 && (
                <div className="card">
                    <h2 className="font-semibold mb-4">Attendance Overview</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {stats.attendance.slice(0, 4).map((stat) => (
                            <div key={stat.subject._id}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span>{stat.subject.name}</span>
                                    <span className="font-medium">{stat.percentage}%</span>
                                </div>
                                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${stat.percentage >= stat.subject.targetAttendance
                                                ? 'bg-green-500'
                                                : 'bg-red-500'
                                            }`}
                                        style={{ width: `${Math.min(stat.percentage, 100)}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
