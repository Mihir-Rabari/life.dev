import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collegeService } from '../services/dataServices';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, isSameDay } from 'date-fns';
import toast from 'react-hot-toast';

export default function SubjectDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [subject, setSubject] = useState(null);
    const [attendance, setAttendance] = useState([]);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [loading, setLoading] = useState(true);
    const [showDialog, setShowDialog] = useState(false);
    const [selectedDate, setSelectedDate] = useState(null);
    const [markStatus, setMarkStatus] = useState('present');

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            const [subRes, attRes] = await Promise.all([
                collegeService.getSubjects(),
                collegeService.getAttendance({ subjectId: id })
            ]);
            const found = subRes.data.data.find(s => s._id === id);
            if (!found) {
                toast.error('Subject not found');
                navigate('/college');
                return;
            }
            setSubject(found);
            setAttendance(attRes.data.data || []);
        } catch (error) {
            toast.error('Failed to fetch data');
            navigate('/college');
        } finally {
            setLoading(false);
        }
    };

    const getAttendanceForDate = (date) => {
        return attendance.find(a => isSameDay(new Date(a.date), date));
    };

    const getStatusStyles = (status) => {
        switch (status) {
            case 'present': return 'bg-success-500 text-white shadow-sm';
            case 'absent': return 'bg-danger-500 text-white shadow-sm';
            case 'leave': return 'bg-warning-500 text-white shadow-sm';
            default: return 'bg-slate-50 hover:bg-slate-100';
        }
    };

    const handleDateClick = (date) => {
        const existing = getAttendanceForDate(date);
        if (!existing) {
            setSelectedDate(date);
            setMarkStatus('present');
            setShowDialog(true);
        }
    };

    const handleMarkAttendance = async () => {
        try {
            await collegeService.markAttendance({
                subjectId: id,
                date: format(selectedDate, 'yyyy-MM-dd'),
                status: markStatus
            });
            toast.success('Attendance marked');
            setShowDialog(false);
            fetchData();
        } catch (error) {
            toast.error('Failed to mark attendance');
        }
    };

    // Calculate stats
    const totalClasses = attendance.length;
    const presentClasses = attendance.filter(a => a.status === 'present').length;
    const absentClasses = attendance.filter(a => a.status === 'absent').length;
    const leaveClasses = attendance.filter(a => a.status === 'leave').length;
    const attendancePercent = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 0;
    const meetsTarget = attendancePercent >= (subject?.targetAttendance || 75);

    // Calendar generation
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDayOfWeek = getDay(monthStart);

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton h-8 w-32"></div>
                <div className="skeleton-card h-40"></div>
                <div className="skeleton-card h-96"></div>
            </div>
        );
    }

    if (!subject) return null;

    return (
        <div className="space-y-6">
            {/* Back Button */}
            <button onClick={() => navigate('/college')} className="flex items-center gap-2 text-slate-500 hover:text-primary-500 transition-colors font-medium">
                <span>←</span> Back to College
            </button>

            {/* Subject Header */}
            <div className={`card bg-gradient-to-r ${meetsTarget ? 'from-success-600 to-success-500' : 'from-danger-600 to-danger-500'} text-white border-0`}>
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold">{subject.name}</h1>
                        <p className="text-white/80 mt-1">{subject.code} • 👨‍🏫 {subject.faculty}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-5xl font-bold">{attendancePercent}%</p>
                        <p className="text-white/80 text-sm mt-1">Target: {subject.targetAttendance}%</p>
                        <span className="inline-block mt-2 text-lg">{meetsTarget ? '✅ On Track' : '⚠️ Below Target'}</span>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-3 gap-4">
                <div className="stat-card border-success-500">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">✅</span>
                        <div>
                            <p className="stat-value text-success-600">{presentClasses}</p>
                            <p className="stat-label">Present</p>
                        </div>
                    </div>
                </div>
                <div className="stat-card border-danger-500">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">❌</span>
                        <div>
                            <p className="stat-value text-danger-600">{absentClasses}</p>
                            <p className="stat-label">Absent</p>
                        </div>
                    </div>
                </div>
                <div className="stat-card border-warning-500">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">📅</span>
                        <div>
                            <p className="stat-value text-warning-600">{leaveClasses}</p>
                            <p className="stat-label">Leave</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Calendar */}
            <div className="card">
                {/* Legend at top */}
                <div className="flex gap-4 justify-center mb-6 p-3 bg-slate-50 rounded-xl">
                    <span className="flex items-center gap-2 text-sm font-medium">
                        <span className="w-4 h-4 rounded bg-success-500"></span> Present
                    </span>
                    <span className="flex items-center gap-2 text-sm font-medium">
                        <span className="w-4 h-4 rounded bg-danger-500"></span> Absent
                    </span>
                    <span className="flex items-center gap-2 text-sm font-medium">
                        <span className="w-4 h-4 rounded bg-warning-500"></span> Leave
                    </span>
                    <span className="flex items-center gap-2 text-sm font-medium">
                        <span className="w-4 h-4 rounded bg-slate-100 border border-slate-200"></span> No class
                    </span>
                </div>

                {/* Month Navigation */}
                <div className="flex justify-between items-center mb-6">
                    <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="btn btn-secondary">
                        ← Previous
                    </button>
                    <h2 className="text-xl font-bold text-slate-800">{format(currentMonth, 'MMMM yyyy')}</h2>
                    <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="btn btn-secondary">
                        Next →
                    </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-2 mb-3">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-sm font-semibold text-slate-500 py-2">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-2">
                    {/* Empty cells for days before month starts */}
                    {Array.from({ length: startDayOfWeek }).map((_, i) => (
                        <div key={`empty-${i}`} className="aspect-square"></div>
                    ))}

                    {/* Days of month */}
                    {daysInMonth.map(day => {
                        const att = getAttendanceForDate(day);
                        const isToday = isSameDay(day, new Date());
                        const isFuture = day > new Date();

                        return (
                            <div
                                key={day.toISOString()}
                                onClick={() => !isFuture && !att && handleDateClick(day)}
                                className={`
                                    aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-semibold transition-all duration-200
                                    ${att ? getStatusStyles(att.status) : 'bg-slate-50 hover:bg-slate-100 hover:scale-105'}
                                    ${isToday ? 'ring-3 ring-primary-500 ring-offset-2' : ''}
                                    ${isFuture ? 'opacity-30 cursor-not-allowed' : att ? 'cursor-default' : 'cursor-pointer'}
                                `}
                                title={att ? `${att.status} on ${format(day, 'MMM dd')}` : isFuture ? 'Future date' : 'Click to mark attendance'}
                            >
                                <span className={isToday ? 'text-base' : ''}>{format(day, 'd')}</span>
                                {att && (
                                    <span className="text-xs mt-0.5">
                                        {att.status === 'present' ? '✓' : att.status === 'absent' ? '✗' : '○'}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Mark Attendance Dialog */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(false); }}>
                    <div className="dialog-content max-w-sm">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800">Mark Attendance</h2>
                            <p className="text-sm text-slate-500 mt-1">
                                📅 {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                            </p>
                        </div>
                        <div className="dialog-body">
                            <div className="grid grid-cols-3 gap-3">
                                {[
                                    { value: 'present', label: 'Present', icon: '✅', color: 'bg-success-50 border-success-200 text-success-700' },
                                    { value: 'absent', label: 'Absent', icon: '❌', color: 'bg-danger-50 border-danger-200 text-danger-700' },
                                    { value: 'leave', label: 'Leave', icon: '📅', color: 'bg-warning-50 border-warning-200 text-warning-700' }
                                ].map(opt => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setMarkStatus(opt.value)}
                                        className={`py-4 rounded-xl border-2 font-medium transition-all ${markStatus === opt.value
                                                ? opt.color + ' border-opacity-100 scale-105'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                            }`}
                                    >
                                        <span className="text-2xl block mb-1">{opt.icon}</span>
                                        <span className="text-sm">{opt.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="dialog-footer">
                            <button onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button onClick={handleMarkAttendance} className="btn btn-primary">Save</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
