import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import toast from 'react-hot-toast';
import {
    ArrowLeft, Trophy, Eye, Send, Star, Flame,
    XCircle, LogOut, Calendar, Link2, FileText,
    Award, Save, Loader2, Info, CheckCircle2, Check, CheckCheck
} from 'lucide-react';

const statusConfig = {
    interested: {
        icon: Eye,
        color: "bg-slate-100 border-slate-300 text-slate-700"
    },

    registered: {
        icon: Check,
        color: "bg-blue-50 border-blue-300 text-blue-700"
    },

    submitted: {
        icon: Send,
        color: "bg-indigo-50 border-indigo-300 text-indigo-700"
    },

    shortlisted: {
        icon: CheckCheck,
        color: "bg-amber-50 border-amber-300 text-amber-700"
    },

    finalist: {
        icon: Flame,
        color: "bg-orange-50 border-orange-300 text-orange-700"
    },

    winner: {
        icon: Trophy,
        color: "bg-emerald-50 border-emerald-400 text-emerald-700"
    },

    participant: {
        icon: CheckCircle2,
        color: "bg-cyan-50 border-cyan-300 text-cyan-700"
    },

    rejected: {
        icon: XCircle,
        color: "bg-rose-50 border-rose-300 text-rose-700"
    },

    withdrawn: {
        icon: LogOut,
        color: "bg-zinc-100 border-zinc-300 text-zinc-700"
    }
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
        teamName: '',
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
                teamName: h.teamName || '',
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
                <ArrowLeft className="w-4 h-4" /> Back to Hackathons
            </button>

            {/* Header */}
            <div className="card bg-gradient-to-r from-primary-600 to-primary-500 text-white border-0">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-white/20 rounded-xl">
                        <Trophy className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">{isEdit ? 'Edit' : 'Add New'} Hackathon</h1>
                        <p className="text-white/80">{isEdit ? 'Update hackathon details' : 'Track a new hackathon opportunity'}</p>
                    </div>
                </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info Card */}
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <Info className="w-5 h-5 text-primary-500" /> Basic Information
                    </h3>
                    <div className="space-y-4">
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
                        <div>
                            <label className="label">Team Name</label>
                            <input className="input" placeholder="e.g., Code Warriors" value={formData.teamName} onChange={(e) => setFormData({ ...formData, teamName: e.target.value })} />
                        </div>
                    </div>
                </div>

                {/* Status Card */}
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <Award className="w-5 h-5 text-primary-500" /> Status
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                        {Object.entries(statusConfig).map(([key, { icon: Icon, color }]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setFormData({ ...formData, status: key })}
                                className={`py-3 px-3 rounded-xl border-2 font-medium text-sm capitalize transition-all flex items-center justify-center gap-2 ${formData.status === key
                                    ? color + ''
                                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                            >
                                <Icon className="w-4 h-4" /> {key}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Dates Card */}
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <Calendar className="w-5 h-5 text-primary-500" /> Dates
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

                {/* Details Card */}
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <FileText className="w-5 h-5 text-primary-500" /> Details
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="label">Theme / Problem Statement</label>
                            <textarea className="input" rows={2} placeholder="What's the hackathon about?" value={formData.theme} onChange={(e) => setFormData({ ...formData, theme: e.target.value })} />
                        </div>
                        <div>
                            <label className="label">Website URL</label>
                            <div className="relative">
                                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                <input type="url" className="input pl-10" placeholder="https://hackathon.example.com" value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label className="label">Notes</label>
                            <textarea className="input" rows={3} placeholder="Any additional notes, team members, ideas..." value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 justify-end">
                    <button type="button" onClick={() => navigate('/hackathons')} className="btn btn-secondary">
                        Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? (
                            <span className="flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Save className="w-4 h-4" /> {isEdit ? 'Update' : 'Create'} Hackathon
                            </span>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
