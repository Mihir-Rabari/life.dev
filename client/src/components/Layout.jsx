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
        <div className="flex min-h-screen">
            {/* Sidebar */}
            <aside className="w-64 bg-gray-900 text-white p-4 flex flex-col">
                <div className="mb-8">
                    <h1 className="text-xl font-bold text-primary-500">Life.Dev</h1>
                    <p className="text-sm text-gray-400">Personal ERP</p>
                </div>

                <nav className="flex-1 space-y-1">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive
                                    ? 'bg-primary-500 text-white'
                                    : 'text-gray-300 hover:bg-gray-800'
                                }`
                            }
                        >
                            <span>{item.icon}</span>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="border-t border-gray-700 pt-4 mt-4">
                    <div className="text-sm text-gray-400 mb-2">
                        {user?.name}
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full text-left text-red-400 hover:text-red-300 text-sm"
                    >
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-6 overflow-auto">
                <Outlet />
            </main>
        </div>
    );
}
