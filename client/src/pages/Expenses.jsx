import { useState, useEffect } from 'react';
import { expenseService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const categories = ['food', 'transport', 'shopping', 'education', 'entertainment', 'bills', 'other'];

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
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Expenses</h1>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">+ Add Expense</button>
            </div>

            {analytics && (
                <div className="grid grid-cols-4 gap-4 mb-6">
                    <div className="card"><p className="text-sm text-gray-500">Today</p><p className="text-2xl font-bold">₹{analytics.today}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">This Week</p><p className="text-2xl font-bold">₹{analytics.thisWeek}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">This Month</p><p className="text-2xl font-bold">₹{analytics.thisMonth}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">Categories</p><p className="text-2xl font-bold">{analytics.categoryBreakdown?.length || 0}</p></div>
                </div>
            )}

            <div className="grid gap-2">
                {expenses.map(e => (
                    <div key={e._id} className="card flex justify-between items-center">
                        <div>
                            <p className="font-medium text-lg text-red-500">₹{e.amount}</p>
                            <p className="text-sm text-gray-500">{e.category} • {e.paymentMethod} • {format(new Date(e.date), 'MMM dd')}</p>
                            {e.description && <p className="text-sm text-gray-400">{e.description}</p>}
                        </div>
                        <button onClick={() => handleDelete(e._id)} className="text-red-500">×</button>
                    </div>
                ))}
            </div>

            {showDialog && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <form onSubmit={handleSubmit} className="card w-full max-w-md">
                        <h2 className="text-lg font-bold mb-4">Add Expense</h2>
                        <div className="space-y-3">
                            <input type="number" className="input" placeholder="Amount" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
                            <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <input type="date" className="input" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                            <select className="input" value={formData.paymentMethod} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}>
                                <option value="cash">Cash</option>
                                <option value="card">Card</option>
                                <option value="upi">UPI</option>
                                <option value="net_banking">Net Banking</option>
                            </select>
                            <input className="input" placeholder="Description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                        </div>
                        <div className="flex gap-2 justify-end mt-4">
                            <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Add</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
