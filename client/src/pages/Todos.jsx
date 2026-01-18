import { useState, useEffect } from 'react';
import { todoService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const priorityConfig = {
    low: { badge: 'badge-neutral', icon: '🟢' },
    medium: { badge: 'badge-warning', icon: '🟡' },
    high: { badge: 'badge-danger', icon: '🔴' }
};

const categoryConfig = {
    personal: { icon: '👤' },
    work: { icon: '💼' },
    hackathon: { icon: '🏆' },
    assignment: { icon: '📝' }
};

export default function Todos() {
    const [todos, setTodos] = useState({ todo: [], in_progress: [], completed: [] });
    const [stats, setStats] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({ title: '', description: '', dueDate: '', category: 'personal', priority: 'medium' });
    const [draggedTodo, setDraggedTodo] = useState(null);

    useEffect(() => {
        fetchTodos();
        fetchStats();
    }, []);

    const fetchTodos = async () => {
        try {
            const res = await todoService.getAll({ showCompleted: 'true' });
            const all = res.data.data;
            setTodos({
                todo: all.filter(t => t.status === 'todo'),
                in_progress: all.filter(t => t.status === 'in_progress'),
                completed: all.filter(t => t.status === 'completed')
            });
        } catch (error) {
            toast.error('Failed to fetch todos');
        }
    };

    const fetchStats = async () => {
        try {
            const res = await todoService.getStats();
            setStats(res.data.data);
        } catch (error) { }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                title: formData.title,
                description: formData.description,
                category: formData.category,
                priority: formData.priority,
                status: 'todo'
            };
            if (formData.dueDate) {
                payload.dueDate = new Date(formData.dueDate).toISOString();
            }
            await todoService.create(payload);
            toast.success('Todo created');
            setShowDialog(false);
            setFormData({ title: '', description: '', dueDate: '', category: 'personal', priority: 'medium' });
            fetchTodos();
            fetchStats();
        } catch (error) {
            toast.error('Failed to create todo');
        }
    };

    const handleDelete = async (id, isAuto) => {
        if (isAuto) { toast.error('Cannot delete auto-generated todos'); return; }
        if (!confirm('Delete this todo?')) return;
        try {
            await todoService.delete(id);
            toast.success('Deleted');
            fetchTodos();
            fetchStats();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const handleDrop = async (newStatus) => {
        if (!draggedTodo || draggedTodo.status === newStatus) { setDraggedTodo(null); return; }
        try {
            await todoService.updateStatus(draggedTodo._id, newStatus);
            toast.success('Status updated');
            fetchTodos();
            fetchStats();
        } catch (error) {
            toast.error('Failed to update status');
        }
        setDraggedTodo(null);
    };

    const Column = ({ title, items, status, color, icon }) => (
        <div
            className={`rounded-2xl p-4 min-h-[65vh] bg-slate-50 border-2 border-dashed border-transparent transition-all ${draggedTodo && draggedTodo.status !== status ? 'border-primary-300 bg-primary-50/30' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(status)}
        >
            <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">{icon}</span>
                <h3 className="font-semibold text-slate-700">{title}</h3>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${color}`}>{items.length}</span>
            </div>
            <div className="space-y-3">
                {items.length === 0 ? (
                    <div className="text-center text-slate-400 text-sm py-8">
                        {status === 'todo' && 'Add a task to get started'}
                        {status === 'in_progress' && 'Drag tasks here'}
                        {status === 'completed' && 'Completed tasks appear here'}
                    </div>
                ) : (
                    items.map(todo => {
                        const priority = priorityConfig[todo.priority] || priorityConfig.medium;
                        const category = categoryConfig[todo.category] || categoryConfig.personal;

                        return (
                            <div
                                key={todo._id}
                                draggable
                                onDragStart={() => setDraggedTodo(todo)}
                                onDragEnd={() => setDraggedTodo(null)}
                                className={`card card-compact cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 ${draggedTodo?._id === todo._id ? 'opacity-50 scale-95 rotate-2' : ''}`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-semibold text-slate-800">{todo.title}</span>
                                    {!todo.isAutoGenerated && (
                                        <button onClick={() => handleDelete(todo._id, todo.isAutoGenerated)} className="text-slate-400 hover:text-danger-500 text-lg leading-none transition-colors">×</button>
                                    )}
                                </div>
                                {todo.description && (
                                    <p className="text-sm text-slate-500 mb-2 line-clamp-2">{todo.description}</p>
                                )}
                                <div className="flex gap-1 flex-wrap">
                                    <span className="badge badge-neutral">
                                        {category.icon} {todo.category}
                                    </span>
                                    <span className={`badge ${priority.badge}`}>
                                        {priority.icon} {todo.priority}
                                    </span>
                                    {todo.isAutoGenerated && <span className="badge badge-info">🔗 Auto</span>}
                                </div>
                                {todo.dueDate && (
                                    <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                                        📅 Due: {format(new Date(todo.dueDate), 'MMM dd, yyyy')}
                                    </p>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">Todo Board</h1>
                    <p className="section-subtitle">Drag and drop to organize your tasks</p>
                </div>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">
                    <span>+</span> Add Todo
                </button>
            </div>

            {/* Stats */}
            {stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="stat-card border-slate-300">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">📋</span>
                            <div>
                                <p className="stat-value">{stats.total}</p>
                                <p className="stat-label">Active</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-info-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">🔄</span>
                            <div>
                                <p className="stat-value text-info-600">{stats.inProgress}</p>
                                <p className="stat-label">In Progress</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-success-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">✅</span>
                            <div>
                                <p className="stat-value text-success-600">{stats.completedToday}</p>
                                <p className="stat-label">Done Today</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-danger-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">⚠️</span>
                            <div>
                                <p className="stat-value text-danger-600">{stats.overdue}</p>
                                <p className="stat-label">Overdue</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Kanban Board */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
                <Column title="To Do" items={todos.todo} status="todo" color="bg-slate-200 text-slate-600" icon="📋" />
                <Column title="In Progress" items={todos.in_progress} status="in_progress" color="bg-info-100 text-info-700" icon="🔄" />
                <Column title="Completed" items={todos.completed} status="completed" color="bg-success-100 text-success-700" icon="✅" />
            </div>

            {/* Add Todo Dialog */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(false); }}>
                    <form onSubmit={handleSubmit} className="dialog-content">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800">✅ Add Todo</h2>
                            <p className="text-sm text-slate-500 mt-1">Create a new task to track</p>
                        </div>
                        <div className="dialog-body space-y-4">
                            <div>
                                <label className="label">Title *</label>
                                <input className="input" placeholder="e.g., Complete project report" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                            </div>
                            <div>
                                <label className="label">Description</label>
                                <textarea className="input" placeholder="Add more details..." rows={2} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                            </div>
                            <div>
                                <label className="label">Due Date</label>
                                <input type="datetime-local" className="input" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Category</label>
                                    <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                        <option value="personal">👤 Personal</option>
                                        <option value="work">💼 Work</option>
                                        <option value="hackathon">🏆 Hackathon</option>
                                        <option value="assignment">📝 Assignment</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Priority</label>
                                    <select className="input" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                                        <option value="low">🟢 Low</option>
                                        <option value="medium">🟡 Medium</option>
                                        <option value="high">🔴 High</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="dialog-footer">
                            <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Create Todo</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
