import { useState, useEffect } from 'react';
import { expenseService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
    Wallet, Plus, Trash2, Calendar, CreditCard, Smartphone, Building2,
    UtensilsCrossed, Car, ShoppingBag, BookOpen, Film, FileText, Package,
    TrendingUp, BarChart3, Banknote, X, Save
} from 'lucide-react';

const categoryConfig = {
    food: { icon: UtensilsCrossed, color: 'border-warning-500', bg: 'bg-warning-50 text-warning-600' },
    transport: { icon: Car, color: 'border-info-500', bg: 'bg-info-50 text-info-600' },
    shopping: { icon: ShoppingBag, color: 'border-primary-500', bg: 'bg-primary-50 text-primary-600' },
    education: { icon: BookOpen, color: 'border-success-500', bg: 'bg-success-50 text-success-600' },
    entertainment: { icon: Film, color: 'border-danger-500', bg: 'bg-danger-50 text-danger-600' },
    bills: { icon: FileText, color: 'border-slate-400', bg: 'bg-slate-100 text-slate-600' },
    other: { icon: Package, color: 'border-slate-400', bg: 'bg-slate-100 text-slate-600' }
};

const paymentConfig = {
    cash: { icon: Banknote, label: 'Cash' },
    card: { icon: CreditCard, label: 'Card' },
    upi: { icon: Smartphone, label: 'UPI' },
    net_banking: { icon: Building2, label: 'Net Banking' }
};

export default function Expenses() {
    const [expenses, setExpenses] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({ amount: '', category: 'food', date: format(new Date(), 'yyyy-MM-dd'), description: '', paymentMethod: 'upi' });

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [expRes, anaRes] = await Promise.all([expenseService.getAll(), expenseService.getAnalytics()]);
            setExpenses(expRes.data.data);
            setAnalytics(anaRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch expenses');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await expenseService.create(formData);
            toast.success('Expense added');
            setShowDialog(false);
            setFormData({ amount: '', category: 'food', date: format(new Date(), 'yyyy-MM-dd'), description: '', paymentMethod: 'upi' });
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

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title flex items-center gap-2">
                        <Wallet className="w-7 h-7 text-primary-500" />
                        Expense Tracker
                    </h1>
                    <p className="section-subtitle">Track your spending and analyze expenses</p>
                </div>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">
                    <Plus className="w-4 h-4" /> Add Expense
                </button>
            </div>

            {/* Analytics Stats */}
            {analytics && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="stat-card border-danger-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">Today</p>
                                <p className="stat-value text-danger-600 mt-1">₹{analytics.today || 0}</p>
                            </div>
                            <div className="p-2 rounded-xl bg-danger-50">
                                <Wallet className="w-5 h-5 text-danger-600" />
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-warning-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">This Week</p>
                                <p className="stat-value text-warning-600 mt-1">₹{analytics.thisWeek || 0}</p>
                            </div>
                            <div className="p-2 rounded-xl bg-warning-50">
                                <TrendingUp className="w-5 h-5 text-warning-600" />
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-primary-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">This Month</p>
                                <p className="stat-value text-primary-600 mt-1">₹{analytics.thisMonth || 0}</p>
                            </div>
                            <div className="p-2 rounded-xl bg-primary-50">
                                <BarChart3 className="w-5 h-5 text-primary-600" />
                            </div>
                        </div>
                    </div>
                    <div className="stat-card border-info-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">Categories</p>
                                <p className="stat-value text-info-600 mt-1">{analytics.categoryBreakdown?.length || 0}</p>
                            </div>
                            <div className="p-2 rounded-xl bg-info-50">
                                <Package className="w-5 h-5 text-info-600" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Expense List */}
            {expenses.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <Wallet className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="empty-state-title">No expenses recorded</p>
                        <p className="empty-state-text">Start tracking your spending to get insights.</p>
                        <button onClick={() => setShowDialog(true)} className="btn btn-primary">Add Expense</button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3">
                    {expenses.map(e => {
                        const cat = categoryConfig[e.category] || categoryConfig.other;
                        const payment = paymentConfig[e.paymentMethod] || paymentConfig.upi;
                        const CategoryIcon = cat.icon;
                        const PaymentIcon = payment.icon;

                        return (
                            <div key={e._id} className={`card card-hover card-bordered ${cat.color} group`}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`p-3 rounded-xl ${cat.bg}`}>
                                            <CategoryIcon className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-2xl font-bold text-danger-600">₹{e.amount}</p>
                                            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                                                <span className="badge badge-neutral capitalize">{e.category}</span>
                                                <span className="flex items-center gap-1">
                                                    <PaymentIcon className="w-3 h-3" /> {payment.label}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" /> {format(new Date(e.date), 'MMM dd')}
                                                </span>
                                            </div>
                                            {e.description && <p className="text-sm text-slate-400 mt-1 italic">"{e.description}"</p>}
                                        </div>
                                    </div>
                                    <button onClick={() => handleDelete(e._id)} className="btn btn-danger btn-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Trash2 className="w-3 h-3" />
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
                    <div className="dialog-content">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                <Wallet className="w-5 h-5 text-primary-500" /> Add Expense
                            </h2>
                            <button onClick={() => setShowDialog(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="dialog-body space-y-4">
                                <div>
                                    <label className="label">Amount (₹) *</label>
                                    <input type="number" className="input" placeholder="0" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
                                </div>
                                <div>
                                    <label className="label">Category</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {Object.entries(categoryConfig).map(([key, { icon: Icon, bg }]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, category: key })}
                                                className={`py-2 rounded-xl border-2 text-xs font-medium capitalize transition-all flex flex-col items-center gap-1 ${formData.category === key
                                                        ? bg + ' border-primary-300 ring-2 ring-primary-200'
                                                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                <Icon className="w-4 h-4" />
                                                {key}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="label">Date *</label>
                                        <input type="date" className="input" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="label">Payment Method</label>
                                        <select className="input" value={formData.paymentMethod} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}>
                                            {Object.entries(paymentConfig).map(([key, { label }]) => (
                                                <option key={key} value={key}>{label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="label">Description</label>
                                    <input className="input" placeholder="What was this expense for?" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                                </div>
                            </div>
                            <div className="dialog-footer">
                                <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    <Save className="w-4 h-4" /> Add Expense
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
