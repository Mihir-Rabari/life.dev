import { useState, useEffect } from 'react';
import { hourlogService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function HourLogs() {
    const [logs, setLogs] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({ activity: '', category: 'work', date: '', startTime: '', endTime: '' });

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [logRes, anaRes] = await Promise.all([hourlogService.getAll(), hourlogService.getAnalytics()]);
            setLogs(logRes.data.data);
            setAnalytics(anaRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Combine date and time into ISO8601 datetime strings
            const startDateTime = new Date(`${formData.date}T${formData.startTime}`);
            const endDateTime = new Date(`${formData.date}T${formData.endTime}`);
            // Calculate duration in minutes
            const duration = Math.round((endDateTime - startDateTime) / (1000 * 60));

            const payload = {
                activity: formData.activity,
                category: formData.category,
                date: formData.date,
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                duration: duration
            };
            await hourlogService.create(payload);
            toast.success('Logged');
            setShowDialog(false);
            setFormData({ activity: '', category: 'work', date: '', startTime: '', endTime: '' });
            fetchData();
        } catch (error) { toast.error('Failed'); }
    };

    const formatMinutes = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Hour Logger</h1>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">+ Log Hours</button>
            </div>

            {analytics && (
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="card"><p className="text-sm text-gray-500">Today</p><p className="text-2xl font-bold">{formatMinutes(analytics.today)}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">This Week</p><p className="text-2xl font-bold">{formatMinutes(analytics.thisWeek)}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">This Month</p><p className="text-2xl font-bold">{formatMinutes(analytics.thisMonth)}</p></div>
                </div>
            )}

            <div className="grid gap-2">
                {logs.map(l => (
                    <div key={l._id} className="card">
                        <div className="flex justify-between">
                            <span className="font-medium">{l.activity}</span>
                            <span className="font-bold text-primary-500">{formatMinutes(l.duration)}</span>
                        </div>
                        <p className="text-sm text-gray-500">{l.category} • {format(new Date(l.date), 'MMM dd')}</p>
                    </div>
                ))}
            </div>

            {showDialog && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <form onSubmit={handleSubmit} className="card w-full max-w-md">
                        <h2 className="text-lg font-bold mb-4">Log Hours</h2>
                        <div className="space-y-3">
                            <input className="input" placeholder="Activity" value={formData.activity} onChange={(e) => setFormData({ ...formData, activity: e.target.value })} required />
                            <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                <option value="work">Work</option>
                                <option value="study">Study</option>
                                <option value="project">Project</option>
                                <option value="learning">Learning</option>
                                <option value="other">Other</option>
                            </select>
                            <input type="date" className="input" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                            <div className="grid grid-cols-2 gap-2">
                                <input type="time" className="input" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} required />
                                <input type="time" className="input" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} required />
                            </div>
                        </div>
                        <div className="flex gap-2 justify-end mt-4">
                            <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Log</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
