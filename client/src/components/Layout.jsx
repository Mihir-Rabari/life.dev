import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/hackathons', label: 'Hackathons', icon: '🏆' },
    { path: '/leaves', label: 'Leaves', icon: '📅' },
    { path: '/college', label: 'College', icon: '📚' },
    { path: '/todos', label: 'Todos', icon: '✅' },
    { path: '/expenses', label: 'Expenses', icon: '💰' },
    { path: '/hourlogs', label: 'Hour Logger', icon: '⏱️' },
    { path: '/focus', label: 'Focus', icon: '🎯' },
];

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="flex min-h-screen bg-slate-50">
            {/* Sidebar */}
            <aside className="w-72 bg-gradient-to-b from-slate-800 to-slate-900 text-white flex flex-col shadow-xl">
                {/* Logo */}
                <div className="p-6 border-b border-white/10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                            L
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white">Life.Dev</h1>
                            <p className="text-xs text-slate-400">Personal ERP System</p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                    ? 'bg-gradient-to-r from-primary-500/20 to-primary-500/10 text-primary-400 border-l-4 border-primary-500 -ml-px font-semibold'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                }`
                            }
                        >
                            <span className="text-xl">{item.icon}</span>
                            <span className="text-sm">{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                {/* User Section */}
                <div className="p-4 border-t border-white/10">
                    <div className="flex items-center gap-3 mb-4 px-2">
                        <div className="avatar">
                            {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                                {user?.name || 'User'}
                            </p>
                            <p className="text-xs text-slate-400 truncate">
                                {user?.email || ''}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 text-slate-400 hover:bg-danger-500/20 hover:text-danger-400 transition-all duration-200 text-sm font-medium"
                    >
                        <span>🚪</span>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 overflow-auto">
                <div className="max-w-7xl mx-auto">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
