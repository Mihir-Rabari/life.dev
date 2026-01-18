import { useState, useEffect } from 'react';
import { focusService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function Focus() {
    const [sessions, setSessions] = useState([]);
    const [stats, setStats] = useState(null);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({ activity: '', category: 'study', startTime: '', endTime: '', focusQuality: 3, distractions: 0 });

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        try {
            const [sesRes, statRes] = await Promise.all([focusService.getAll(), focusService.getStats()]);
            setSessions(sesRes.data.data);
            setStats(statRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            // Convert datetime-local to ISO8601 format
            const payload = {
                activity: formData.activity,
                category: formData.category,
                startTime: new Date(formData.startTime).toISOString(),
                endTime: new Date(formData.endTime).toISOString(),
                focusQuality: formData.focusQuality,
                distractionsCount: formData.distractions  // Server expects distractionsCount
            };
            await focusService.create(payload);
            toast.success('Session logged');
            setShowDialog(false);
            setFormData({ activity: '', category: 'study', startTime: '', endTime: '', focusQuality: 3, distractions: 0 });
            fetchData();
        } catch (error) { toast.error('Failed'); }
    };

    const formatMinutes = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Focus Tracker</h1>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">+ Log Session</button>
            </div>

            {stats && (
                <div className="grid grid-cols-4 gap-4 mb-6">
                    <div className="card"><p className="text-sm text-gray-500">Today</p><p className="text-2xl font-bold">{formatMinutes(stats.today?.totalMinutes || 0)}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">This Week</p><p className="text-2xl font-bold">{formatMinutes(stats.thisWeek?.totalMinutes || 0)}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">Sessions Today</p><p className="text-2xl font-bold">{stats.today?.sessionCount || 0}</p></div>
                    <div className="card"><p className="text-sm text-gray-500">Avg Quality</p><p className="text-2xl font-bold">{'⭐'.repeat(Math.round(stats.today?.avgQuality || 0))}</p></div>
                </div>
            )}

            <div className="grid gap-2">
                {sessions.map(s => (
                    <div key={s._id} className="card">
                        <div className="flex justify-between">
                            <span className="font-medium">{s.activity}</span>
                            <span className="font-bold text-primary-500">{formatMinutes(s.duration || 0)}</span>
                        </div>
                        <div className="flex gap-2 mt-1">
                            <span className="text-xs px-2 py-0.5 bg-gray-100 rounded">{s.category}</span>
                            <span className="text-xs">{'⭐'.repeat(s.focusQuality || 0)}</span>
                            {s.distractions > 0 && <span className="text-xs px-2 py-0.5 bg-orange-100 rounded">{s.distractions} distractions</span>}
                        </div>
                        <p className="text-sm text-gray-400 mt-1">{format(new Date(s.startTime), 'MMM dd, HH:mm')}</p>
                    </div>
                ))}
            </div>

            {showDialog && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <form onSubmit={handleSubmit} className="card w-full max-w-md">
                        <h2 className="text-lg font-bold mb-4">Log Focus Session</h2>
                        <div className="space-y-3">
                            <input className="input" placeholder="Activity" value={formData.activity} onChange={(e) => setFormData({ ...formData, activity: e.target.value })} required />
                            <select className="input" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                                <option value="study">Study</option>
                                <option value="work">Work</option>
                                <option value="project">Project</option>
                                <option value="reading">Reading</option>
                                <option value="other">Other</option>
                            </select>
                            <div className="grid grid-cols-2 gap-2">
                                <input type="datetime-local" className="input" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} required />
                                <input type="datetime-local" className="input" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} required />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="label">Quality (1-5)</label>
                                    <input type="number" min="1" max="5" className="input" value={formData.focusQuality} onChange={(e) => setFormData({ ...formData, focusQuality: parseInt(e.target.value) })} />
                                </div>
                                <div>
                                    <label className="label">Distractions</label>
                                    <input type="number" min="0" className="input" value={formData.distractions} onChange={(e) => setFormData({ ...formData, distractions: parseInt(e.target.value) })} />
                                </div>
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
