import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';
import {
    Trophy, ArrowLeft, Calendar, Users, ExternalLink,
    FileText, Pencil, Trash2, Clock, MapPin, Award,
    Eye, FileEdit, Send, Star, Flame, CheckCircle, XCircle, LogOut
} from 'lucide-react';

const statusConfig = {
    interested: { badge: 'badge-neutral', icon: Eye, label: 'Interested', color: 'bg-slate-100 text-slate-600' },
    registered: { badge: 'badge-info', icon: FileEdit, label: 'Registered', color: 'bg-info-100 text-info-700' },
    submitted: { badge: 'badge-primary', icon: Send, label: 'Submitted', color: 'bg-primary-100 text-primary-700' },
    shortlisted: { badge: 'badge-warning', icon: Star, label: 'Shortlisted', color: 'bg-warning-100 text-warning-700' },
    finalist: { badge: 'badge-primary', icon: Flame, label: 'Finalist', color: 'bg-primary-100 text-primary-700' },
    winner: { badge: 'badge-success', icon: Trophy, label: 'Winner', color: 'bg-success-100 text-success-700' },
    participant: { badge: 'badge-info', icon: CheckCircle, label: 'Participant', color: 'bg-info-100 text-info-700' },
    rejected: { badge: 'badge-danger', icon: XCircle, label: 'Rejected', color: 'bg-danger-100 text-danger-700' },
    withdrawn: { badge: 'badge-neutral', icon: LogOut, label: 'Withdrawn', color: 'bg-slate-100 text-slate-600' }
};

export default function HackathonDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [hackathon, setHackathon] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHackathon();
    }, [id]);

    const fetchHackathon = async () => {
        try {
            const res = await hackathonService.getById(id);
            setHackathon(res.data.data);
        } catch (error) {
            toast.error('Failed to fetch hackathon');
            navigate('/hackathons');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Delete this hackathon?')) return;
        try {
            await hackathonService.delete(id);
            toast.success('Hackathon deleted');
            navigate('/hackathons');
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton h-8 w-32"></div>
                <div className="skeleton-card h-48"></div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="skeleton-card"></div>
                    <div className="skeleton-card"></div>
                </div>
            </div>
        );
    }

    if (!hackathon) return null;

    const config = statusConfig[hackathon.status] || statusConfig.interested;
    const StatusIcon = config.icon;
    const daysUntil = differenceInDays(new Date(hackathon.startDate), new Date());
    const daysLeft = differenceInDays(new Date(hackathon.endDate), new Date());
    const isUpcoming = daysUntil > 0;
    const isOngoing = daysUntil <= 0 && daysLeft >= 0;
    const isPast = daysLeft < 0;

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            {/* Back Button */}
            <button
                onClick={() => navigate('/hackathons')}
                className="flex items-center gap-2 text-slate-500 hover:text-primary-500 transition-colors font-medium"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Hackathons
            </button>

            {/* Header Card */}
            <div className="card">
                <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 rounded-xl ${config.color}`}>
                        <StatusIcon className="w-6 h-6" />
                    </div>
                    <div className="flex gap-2">
                        <Link to={`/hackathons/${id}`} className="btn btn-secondary btn-sm">
                            <Pencil className="w-4 h-4" /> Edit
                        </Link>
                        <button onClick={handleDelete} className="btn btn-danger btn-sm">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <h1 className="text-2xl font-bold text-slate-800 mb-1">{hackathon.name}</h1>
                {hackathon.organizer && (
                    <p className="text-slate-500 text-lg">{hackathon.organizer}</p>
                )}

                <div className="flex flex-wrap gap-3 mt-4">
                    <span className={`badge ${config.badge} capitalize text-sm px-3 py-1`}>
                        {hackathon.status}
                    </span>
                    {isUpcoming && (
                        <span className="badge badge-info text-sm px-3 py-1">
                            <Clock className="w-3 h-3 mr-1" /> Starts in {daysUntil} days
                        </span>
                    )}
                    {isOngoing && (
                        <span className="badge badge-success text-sm px-3 py-1">
                            <Clock className="w-3 h-3 mr-1" /> {daysLeft} days left
                        </span>
                    )}
                    {isPast && (
                        <span className="badge badge-neutral text-sm px-3 py-1">
                            Completed
                        </span>
                    )}
                </div>
            </div>

            {/* Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Dates */}
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <Calendar className="w-5 h-5 text-primary-500" /> Dates
                    </h3>
                    <div className="space-y-3">
                        <div className="flex justify-between">
                            <span className="text-slate-500">Start Date</span>
                            <span className="font-medium">{format(new Date(hackathon.startDate), 'MMMM d, yyyy')}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">End Date</span>
                            <span className="font-medium">{format(new Date(hackathon.endDate), 'MMMM d, yyyy')}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">Duration</span>
                            <span className="font-medium">
                                {differenceInDays(new Date(hackathon.endDate), new Date(hackathon.startDate)) + 1} days
                            </span>
                        </div>
                    </div>
                </div>

                {/* Details */}
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <Award className="w-5 h-5 text-primary-500" /> Details
                    </h3>
                    <div className="space-y-3">
                        {hackathon.prizePool && (
                            <div className="flex justify-between">
                                <span className="text-slate-500">Prize Pool</span>
                                <span className="font-medium text-success-600">{hackathon.prizePool}</span>
                            </div>
                        )}
                        {hackathon.teamName && (
                            <div className="flex justify-between">
                                <span className="text-slate-500">Team</span>
                                <span className="font-medium">{hackathon.teamName}</span>
                            </div>
                        )}
                        {hackathon.url && (
                            <div className="flex justify-between items-center">
                                <span className="text-slate-500">Website</span>
                                <a
                                    href={hackathon.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary-500 hover:underline flex items-center gap-1"
                                >
                                    Visit <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Theme/Description */}
            {hackathon.theme && (
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                        <FileText className="w-5 h-5 text-primary-500" /> Theme / Problem Statement
                    </h3>
                    <p className="text-slate-600 whitespace-pre-wrap">{hackathon.theme}</p>
                </div>
            )}

            {/* Notes */}
            {hackathon.notes && (
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                        <FileText className="w-5 h-5 text-primary-500" /> Notes
                    </h3>
                    <p className="text-slate-600 whitespace-pre-wrap">{hackathon.notes}</p>
                </div>
            )}

            {/* Key Dates */}
            {hackathon.keyDates && hackathon.keyDates.length > 0 && (
                <div className="card">
                    <h3 className="font-semibold text-slate-700 flex items-center gap-2 mb-4">
                        <Clock className="w-5 h-5 text-primary-500" /> Key Dates
                    </h3>
                    <div className="space-y-2">
                        {hackathon.keyDates.map((date, i) => (
                            <div key={i} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                                <span className="text-slate-600">{date.title}</span>
                                <span className="font-medium">{format(new Date(date.date), 'MMM d, yyyy')}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
