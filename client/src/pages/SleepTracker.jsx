import { useState, useEffect } from 'react';
import { sleepService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
    Moon, Sun, Clock, Star, Plus, Trash2, TrendingUp, TrendingDown,
    AlertTriangle, Coffee, Dumbbell, Brain, Smartphone, UtensilsCrossed,
    Wine, BedDouble, X, Save, Loader2
} from 'lucide-react';

const factorConfig = {
    caffeine: { icon: Coffee, label: 'Caffeine', color: 'bg-warning-50 border-warning-300 text-warning-700' },
    exercise: { icon: Dumbbell, label: 'Exercise', color: 'bg-success-50 border-success-300 text-success-700' },
    stress: { icon: Brain, label: 'Stress', color: 'bg-danger-50 border-danger-300 text-danger-700' },
    screen: { icon: Smartphone, label: 'Late Screen', color: 'bg-info-50 border-info-300 text-info-700' },
    late_meal: { icon: UtensilsCrossed, label: 'Late Meal', color: 'bg-warning-50 border-warning-300 text-warning-700' },
    alcohol: { icon: Wine, label: 'Alcohol', color: 'bg-danger-50 border-danger-300 text-danger-700' },
    nap: { icon: BedDouble, label: 'Nap', color: 'bg-info-50 border-info-300 text-info-700' }
};

export default function SleepTracker() {
    const [records, setRecords] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showDialog, setShowDialog] = useState(false);
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        bedTime: '23:00',
        wakeTime: '07:00',
        quality: 3,
        notes: '',
        factors: []
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [recordsRes, analyticsRes] = await Promise.all([
                sleepService.getAll(),
                sleepService.getAnalytics()
            ]);
            setRecords(recordsRes.data.data);
            setAnalytics(analyticsRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch sleep data');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await sleepService.create(formData);
            toast.success('Sleep logged!');
            setShowDialog(false);
            setFormData({
                date: format(new Date(), 'yyyy-MM-dd'),
                bedTime: '23:00',
                wakeTime: '07:00',
                quality: 3,
                notes: '',
                factors: []
            });
            fetchData();
        } catch (error) {
            toast.error('Failed to log sleep');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this sleep record?')) return;
        try {
            await sleepService.delete(id);
            toast.success('Deleted');
            fetchData();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const toggleFactor = (factor) => {
        setFormData(prev => ({
            ...prev,
            factors: prev.factors.includes(factor)
                ? prev.factors.filter(f => f !== factor)
                : [...prev.factors, factor]
        }));
    };

    const formatDuration = (minutes) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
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
                        <Moon className="w-7 h-7 text-primary-500" />
                        Sleep Tracker
                    </h1>
                    <p className="section-subtitle">Track your sleep patterns and quality</p>
                </div>
                <button onClick={() => setShowDialog(true)} className="btn btn-primary">
                    <Plus className="w-4 h-4" /> Log Sleep
                </button>
            </div>

            {/* Stats Grid */}
            {analytics && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="stat-card border-primary-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">Last Night</p>
                                <p className="stat-value mt-1">
                                    {analytics.lastNight ? formatDuration(analytics.lastNight.duration) : '--'}
                                </p>
                                {analytics.lastNight && (
                                    <p className="text-xs text-slate-500 mt-1">
                                        {analytics.lastNight.bedTime} → {analytics.lastNight.wakeTime}
                                    </p>
                                )}
                            </div>
                            <div className="p-2 rounded-xl bg-primary-50">
                                <Moon className="w-5 h-5 text-primary-600" />
                            </div>
                        </div>
                    </div>

                    <div className="stat-card border-success-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">Weekly Avg</p>
                                <p className="stat-value mt-1">{formatDuration(analytics.weekAvg?.duration || 0)}</p>
                                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                    {analytics.weekAvg?.duration >= 420 ? (
                                        <><TrendingUp className="w-3 h-3 text-success-500" /> Good</>
                                    ) : (
                                        <><TrendingDown className="w-3 h-3 text-danger-500" /> Low</>
                                    )}
                                </p>
                            </div>
                            <div className="p-2 rounded-xl bg-success-50">
                                <Clock className="w-5 h-5 text-success-600" />
                            </div>
                        </div>
                    </div>

                    <div className="stat-card border-warning-500">
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">Avg Quality</p>
                                <p className="stat-value mt-1 flex items-center gap-1">
                                    {analytics.weekAvg?.quality?.toFixed(1) || '--'}
                                    <Star className="w-4 h-4 text-warning-500" />
                                </p>
                                <p className="text-xs text-slate-500 mt-1">{analytics.weekAvg?.nights || 0} nights tracked</p>
                            </div>
                            <div className="p-2 rounded-xl bg-warning-50">
                                <Star className="w-5 h-5 text-warning-600" />
                            </div>
                        </div>
                    </div>

                    <div className={`stat-card ${analytics.sleepDebt > 60 ? 'border-danger-500' : 'border-info-500'}`}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="stat-label">Sleep Debt</p>
                                <p className="stat-value mt-1">{formatDuration(analytics.sleepDebt || 0)}</p>
                                <p className="text-xs text-slate-500 mt-1">
                                    {analytics.sleepDebt > 60 ? 'Need more rest' : 'On track'}
                                </p>
                            </div>
                            <div className={`p-2 rounded-xl ${analytics.sleepDebt > 60 ? 'bg-danger-50' : 'bg-info-50'}`}>
                                <AlertTriangle className={`w-5 h-5 ${analytics.sleepDebt > 60 ? 'text-danger-600' : 'text-info-600'}`} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Sleep Records */}
            {records.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <Moon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                        <p className="empty-state-title">No sleep records yet</p>
                        <p className="empty-state-text">Start tracking your sleep to see patterns and insights.</p>
                        <button onClick={() => setShowDialog(true)} className="btn btn-primary">Log Sleep</button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {records.map((record) => (
                        <div key={record._id} className="card card-hover group">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 rounded-xl bg-primary-50">
                                        <Moon className="w-6 h-6 text-primary-600" />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-lg text-slate-800">
                                            {formatDuration(record.duration)}
                                        </p>
                                        <p className="text-slate-500 text-sm">
                                            {format(new Date(record.date), 'EEEE, MMM d')}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDelete(record._id)}
                                    className="btn btn-danger btn-sm opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </div>

                            <div className="flex items-center gap-6 mt-4 text-sm text-slate-500">
                                <div className="flex items-center gap-2">
                                    <Moon className="w-4 h-4" />
                                    <span>{record.bedTime}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Sun className="w-4 h-4" />
                                    <span>{record.wakeTime}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4, 5].map(i => (
                                        <Star
                                            key={i}
                                            className={`w-4 h-4 ${i <= record.quality ? 'text-warning-500 fill-warning-500' : 'text-slate-300'}`}
                                        />
                                    ))}
                                </div>
                            </div>

                            {record.factors && record.factors.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-3">
                                    {record.factors.map(factor => {
                                        const config = factorConfig[factor];
                                        if (!config) return null;
                                        const Icon = config.icon;
                                        return (
                                            <span key={factor} className="flex items-center gap-1 text-xs px-2 py-1 bg-slate-100 rounded-md text-slate-600">
                                                <Icon className="w-3 h-3" /> {config.label}
                                            </span>
                                        );
                                    })}
                                </div>
                            )}

                            {record.notes && (
                                <p className="text-sm text-slate-400 mt-3 italic">"{record.notes}"</p>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Log Sleep Dialog */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(false); }}>
                    <div className="dialog-content max-w-md">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                <Moon className="w-5 h-5 text-primary-500" /> Log Sleep
                            </h2>
                            <button onClick={() => setShowDialog(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="dialog-body space-y-4">
                                <div>
                                    <label className="label">Date</label>
                                    <input
                                        type="date"
                                        className="input"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="label flex items-center gap-1">
                                            <Moon className="w-4 h-4" /> Bed Time
                                        </label>
                                        <input
                                            type="time"
                                            className="input"
                                            value={formData.bedTime}
                                            onChange={(e) => setFormData({ ...formData, bedTime: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="label flex items-center gap-1">
                                            <Sun className="w-4 h-4" /> Wake Time
                                        </label>
                                        <input
                                            type="time"
                                            className="input"
                                            value={formData.wakeTime}
                                            onChange={(e) => setFormData({ ...formData, wakeTime: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="label">Sleep Quality</label>
                                    <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map(i => (
                                            <button
                                                key={i}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, quality: i })}
                                                className="flex-1 py-3 rounded-xl border-2 transition-all"
                                                style={{
                                                    backgroundColor: i <= formData.quality ? '#fef3c7' : '#f8fafc',
                                                    borderColor: i <= formData.quality ? '#f59e0b' : '#e2e8f0'
                                                }}
                                            >
                                                <Star className={`w-5 h-5 mx-auto ${i <= formData.quality ? 'text-warning-500 fill-warning-500' : 'text-slate-300'}`} />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="label">Factors (optional)</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {Object.entries(factorConfig).map(([key, { icon: Icon, label, color }]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => toggleFactor(key)}
                                                className={`py-2 px-2 rounded-lg border-2 text-xs font-medium transition-all flex flex-col items-center gap-1 ${formData.factors.includes(key)
                                                        ? color + ' ring-2 ring-primary-300'
                                                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                <Icon className="w-4 h-4" />
                                                <span className="truncate">{label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="label">Notes</label>
                                    <textarea
                                        className="input"
                                        rows={2}
                                        placeholder="How did you sleep?"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="dialog-footer">
                                <button type="button" onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    <Save className="w-4 h-4" /> Log Sleep
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
