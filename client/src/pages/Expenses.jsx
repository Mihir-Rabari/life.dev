import { useState, useEffect } from 'react';
import { expenseService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const categoryConfig = {
    food: { icon: '🍔', color: 'border-warning-500' },
    transport: { icon: '🚗', color: 'border-info-500' },
    shopping: { icon: '🛍️', color: 'border-primary-500' },
    education: { icon: '📚', color: 'border-success-500' },
    entertainment: { icon: '🎬', color: 'border-danger-500' },
    bills: { icon: '📄', color: 'border-slate-400' },
    other: { icon: '📦', color: 'border-slate-400' }
};

const paymentIcons = {
    cash: '💵',
    card: '💳',
    upi: '📱',
    net_banking: '🏦'
};

export default function Expenses() {
    const [expenses, setExpenses] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({ amount: '', category: 'food', date: '', description: '', paymentMethod: 'upi' });

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [expRes, anaRes] = await Promise.all([expenseService.getAll(), expenseService.getAnalytics()]);
            setExpenses(expRes.data.data);
            setAnalytics(anaRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch expenses');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await expenseService.create(formData);
            toast.success('Expense added');
            setShowDialog(false);
            setFormData({ amount: '', category: 'food', date: '', description: '', paymentMethod: 'upi' });
            fetchData();
        } catch (error) { toast.error('Failed'); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete?')) return;
        try {
            await expenseService.delete(id);
            toast.success('Deleted');
            fetchData();
        } catch (error) { toast.error('Failed'); }
    };

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">Expense Tracker</h1>
                    <p className="section-subtitle">Track your spending and analyze expenses</p>
                </div>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">
                    <span>+</span> Add Expense
                </button>
            </div>

            {/* Analytics Stats */}
            {analytics && (
                <div className="grid grid-cols-4 gap-4">
                    <div className="stat-card border-danger-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">💰</span>
                            <div>
                                <p className="stat-value text-danger-600">₹{analytics.today || 0}</p>
                                <p className="stat-label">Today</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-warning-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">📅</span>
                            <div>
                                <p className="stat-value text-warning-600">₹{analytics.thisWeek || 0}</p>
                                <p className="stat-label">This Week</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-primary-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">📊</span>
                            <div>
                                <p className="stat-value text-primary-600">₹{analytics.thisMonth || 0}</p>
                                <p className="stat-label">This Month</p>
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-info-500">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl">📂</span>
                            <div>
                                <p className="stat-value text-info-600">{analytics.categoryBreakdown?.length || 0}</p>
                                <p className="stat-label">Categories</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Expense List */}
            {expenses.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <span className="text-6xl mb-4 block">💸</span>
                        <p className="empty-state-title">No expenses recorded</p>
                        <p className="empty-state-text">Start tracking your spending to get insights.</p>
                        <button onClick={() => setShowDialog(true)} className="btn btn-primary">Add Expense</button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3">
                    {expenses.map(e => {
                        const cat = categoryConfig[e.category] || categoryConfig.other;
                        return (
                            <div key={e._id} className={`card card-hover card-bordered ${cat.color} group`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <span className="text-3xl">{cat.icon}</span>
                                        <div>
                                            <p className="text-2xl font-bold text-danger-600">₹{e.amount}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="badge badge-neutral capitalize">{e.category}</span>
                                                <span className="text-sm text-slate-400">
                                                    {paymentIcons[e.paymentMethod]} {e.paymentMethod?.replace('_', ' ')}
                                                </span>
                                                <span className="text-sm text-slate-400">• {format(new Date(e.date), 'MMM dd')}</span>
                                            </div>
                                            {e.description && <p className="text-sm text-slate-400 mt-1 italic">"{e.description}"</p>}
                                        </div>
                                    </div>
                                    <button onClick={() => handleDelete(e._id)} className="btn btn-danger btn-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                        🗑️
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add Expense Dialog */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(false); }}>
                    <form onSubmit={handleSubmit} className="dialog-content">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800">💰 Add Expense</h2>
                            <p className="text-sm text-slate-500 mt-1">Track a new expense</p>
                        </div>
                        <div className="dialog-body space-y-4">
                            <div>
                                <label className="label">Amount (₹) *</label>
                                <input type="number" className="input" placeholder="0" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Category</label>
                                    <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                        {Object.entries(categoryConfig).map(([key, { icon }]) => (
                                            <option key={key} value={key}>{icon} {key}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Date *</label>
                                    <input type="date" className="input" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                                </div>
                            </div>
                            <div>
                                <label className="label">Payment Method</label>
                                <select className="input" value={formData.paymentMethod} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}>
                                    <option value="cash">💵 Cash</option>
                                    <option value="card">💳 Card</option>
                                    <option value="upi">📱 UPI</option>
                                    <option value="net_banking">🏦 Net Banking</option>
                                </select>
                            </div>
                            <div>
                                <label className="label">Description</label>
                                <input className="input" placeholder="What was this expense for?" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                            </div>
                        </div>
                        <div className="dialog-footer">
                            <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Add Expense</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
