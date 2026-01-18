import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import toast from 'react-hot-toast';

const statusConfig = {
    interested: { icon: '👀', color: 'bg-slate-100 border-slate-300 text-slate-700' },
    registered: { icon: '✅', color: 'bg-success-50 border-success-300 text-success-700' },
    submitted: { icon: '📤', color: 'bg-info-50 border-info-300 text-info-700' },
    shortlisted: { icon: '⭐', color: 'bg-warning-50 border-warning-300 text-warning-700' },
    finalist: { icon: '🏅', color: 'bg-primary-50 border-primary-300 text-primary-700' },
    winner: { icon: '🏆', color: 'bg-success-50 border-success-300 text-success-700' },
    participant: { icon: '🎖️', color: 'bg-info-50 border-info-300 text-info-700' },
    rejected: { icon: '❌', color: 'bg-danger-50 border-danger-300 text-danger-700' },
    withdrawn: { icon: '🚪', color: 'bg-slate-100 border-slate-300 text-slate-700' }
};

export default function HackathonForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        organizer: '',
        theme: '',
        startDate: '',
        endDate: '',
        status: 'interested',
        prizePool: '',
        url: '',
        notes: ''
    });

    useEffect(() => {
        if (isEdit) fetchHackathon();
    }, [id]);

    const fetchHackathon = async () => {
        try {
            const res = await hackathonService.getById(id);
            const h = res.data.data;
            setFormData({
                name: h.name,
                organizer: h.organizer || '',
                theme: h.theme || '',
                startDate: h.startDate?.split('T')[0] || '',
                endDate: h.endDate?.split('T')[0] || '',
                status: h.status,
                prizePool: h.prizePool || '',
                url: h.url || '',
                notes: h.notes || ''
            });
        } catch (error) {
            toast.error('Failed to fetch hackathon');
            navigate('/hackathons');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.name || !formData.startDate || !formData.endDate) {
            toast.error('Please fill required fields');
            return;
        }
        setLoading(true);
        try {
            if (isEdit) {
                await hackathonService.update(id, formData);
                toast.success('Hackathon updated');
            } else {
                await hackathonService.create(formData);
                toast.success('Hackathon created');
            }
            navigate('/hackathons');
        } catch (error) {
            toast.error('Failed to save');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Back Button */}
            <button onClick={() => navigate('/hackathons')} className="flex items-center gap-2 text-slate-500 hover:text-primary-500 transition-colors font-medium">
                <span>←</span> Back to Hackathons
            </button>

            {/* Header */}
            <div className="text-center">
                <span className="text-5xl mb-4 block">🏆</span>
                <h1 className="text-2xl font-bold text-slate-800">{isEdit ? 'Edit' : 'Add New'} Hackathon</h1>
                <p className="text-slate-500 mt-1">{isEdit ? 'Update hackathon details' : 'Track a new hackathon opportunity'}</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="card space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                        <span>📋</span> Basic Information
                    </h3>
                    <div>
                        <label className="label">Hackathon Name *</label>
                        <input className="input" placeholder="e.g., HackMIT 2026" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="label">Organizer</label>
                            <input className="input" placeholder="e.g., MIT" value={formData.organizer} onChange={(e) => setFormData({ ...formData, organizer: e.target.value })} />
                        </div>
                        <div>
                            <label className="label">Prize Pool</label>
                            <input className="input" placeholder="e.g., $10,000" value={formData.prizePool} onChange={(e) => setFormData({ ...formData, prizePool: e.target.value })} />
                        </div>
                    </div>
                </div>

                <div className="divider"></div>

                {/* Status */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                        <span>🎯</span> Status
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                        {Object.entries(statusConfig).map(([key, { icon, color }]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setFormData({ ...formData, status: key })}
                                className={`py-2 px-3 rounded-xl border-2 font-medium text-sm capitalize transition-all ${formData.status === key
                                        ? color + ' ring-2 ring-offset-1 ring-primary-300'
                                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                            >
                                <span className="mr-1">{icon}</span> {key}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="divider"></div>

                {/* Dates */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                        <span>📅</span> Dates
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="label">Start Date *</label>
                            <input type="date" className="input" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} required />
                        </div>
                        <div>
                            <label className="label">End Date *</label>
                            <input type="date" className="input" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} required />
                        </div>
                    </div>
                </div>

                <div className="divider"></div>

                {/* Details */}
                <div className="space-y-4">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                        <span>📝</span> Details
                    </h3>
                    <div>
                        <label className="label">Theme / Problem Statement</label>
                        <textarea className="input" rows={2} placeholder="What's the hackathon about?" value={formData.theme} onChange={(e) => setFormData({ ...formData, theme: e.target.value })} />
                    </div>
                    <div>
                        <label className="label">URL</label>
                        <input type="url" className="input" placeholder="https://hackathon.example.com" value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })} />
                    </div>
                    <div>
                        <label className="label">Notes</label>
                        <textarea className="input" rows={3} placeholder="Any additional notes, team members, ideas..." value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                    <button type="button" onClick={() => navigate('/hackathons')} className="btn btn-secondary">
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? (
                            <span className="flex items-center gap-2">
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                Saving...
                            </span>
                        ) : (
                            isEdit ? 'Update Hackathon' : 'Create Hackathon'
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
