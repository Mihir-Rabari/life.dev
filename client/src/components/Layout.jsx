import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, Trophy, Calendar, GraduationCap, CheckSquare,
    Wallet, Moon, Target, LogOut, Menu, X, CalendarDays, Palmtree
} from 'lucide-react';

const navItems = [
    { path: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { path: '/calendar', label: 'Calendar', Icon: CalendarDays },
    { path: '/hackathons', label: 'Hackathons', Icon: Trophy },
    { path: '/leaves', label: 'Leaves', Icon: Palmtree },
    { path: '/college', label: 'College', Icon: GraduationCap },
    { path: '/todos', label: 'Todos', Icon: CheckSquare },
    { path: '/expenses', label: 'Expenses', Icon: Wallet },
    { path: '/sleep', label: 'Sleep', Icon: Moon },
    { path: '/focus', label: 'Focus', Icon: Target },
];

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const closeSidebar = () => setSidebarOpen(false);

    return (
        <div className="flex min-h-screen bg-slate-50">
            {/* Mobile Header */}
            <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-center justify-between px-4 z-40 shadow-lg">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl flex items-center justify-center text-white font-bold shadow-lg">
                        L
                    </div>
                    <span className="font-bold text-lg">Life.Dev</span>
                </div>
                <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors"
                >
                    {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
            </header>

            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar */}
            <aside className={`
                fixed lg:static inset-y-0 left-0 z-50 w-72 
                bg-gradient-to-b from-slate-800 to-slate-900 text-white flex flex-col shadow-xl
                transform transition-transform duration-300 ease-in-out
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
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
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={closeSidebar}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                    ? 'bg-gradient-to-r from-primary-500/20 to-primary-500/10 text-primary-400 border-l-4 border-primary-500 -ml-px font-semibold'
                                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                }`
                            }
                        >
                            <item.Icon className="w-5 h-5" />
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
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 lg:ml-0 pt-16 lg:pt-0 pb-20 lg:pb-0 overflow-auto">
                <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 safe-area-bottom">
                <div className="grid grid-cols-5 gap-1 p-1">
                    {navItems.slice(0, 5).map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex flex-col items-center justify-center py-2 rounded-lg transition-colors ${isActive
                                    ? 'text-primary-600 bg-primary-50'
                                    : 'text-slate-400 hover:text-slate-600'
                                }`
                            }
                        >
                            <item.Icon className="w-5 h-5" />
                            <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
                        </NavLink>
                    ))}
                </div>
            </nav>
        </div>
    );
}
