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

    const getStatusColor = (status) => {
        switch (status) {
            case 'present': return 'bg-green-500 text-white';
            case 'absent': return 'bg-red-500 text-white';
            case 'leave': return 'bg-yellow-500 text-white';
            default: return 'bg-gray-100';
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
    const attendancePercent = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 0;

    // Calendar generation
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDayOfWeek = getDay(monthStart);

    if (loading) return <div className="text-center py-8">Loading...</div>;
    if (!subject) return null;

    return (
        <div>
            {/* Back Button */}
            <button onClick={() => navigate('/college')} className="text-primary-500 mb-4 hover:underline">
                ← Back to College
            </button>

            {/* Subject Header */}
            <div className="card mb-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold">{subject.name}</h1>
                        <p className="text-gray-500">{subject.code} • {subject.faculty}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-gray-500">Target: {subject.targetAttendance}%</p>
                        <p className={`text-3xl font-bold ${attendancePercent >= subject.targetAttendance ? 'text-green-500' : 'text-red-500'}`}>
                            {attendancePercent}%
                        </p>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                    <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-green-600">{presentClasses}</p>
                        <p className="text-xs text-gray-500">Present</p>
                    </div>
                    <div className="bg-red-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-red-600">{attendance.filter(a => a.status === 'absent').length}</p>
                        <p className="text-xs text-gray-500">Absent</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-3">
                        <p className="text-2xl font-bold text-yellow-600">{attendance.filter(a => a.status === 'leave').length}</p>
                        <p className="text-xs text-gray-500">Leave</p>
                    </div>
                </div>
            </div>

            {/* Calendar */}
            <div className="card">
                {/* Month Navigation */}
                <div className="flex justify-between items-center mb-4">
                    <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="btn btn-secondary">
                        ← Prev
                    </button>
                    <h2 className="text-lg font-bold">{format(currentMonth, 'MMMM yyyy')}</h2>
                    <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="btn btn-secondary">
                        Next →
                    </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                    {/* Empty cells for days before month starts */}
                    {Array.from({ length: startDayOfWeek }).map((_, i) => (
                        <div key={`empty-${i}`} className="h-12"></div>
                    ))}

                    {/* Days of month */}
                    {daysInMonth.map(day => {
                        const att = getAttendanceForDate(day);
                        const isToday = isSameDay(day, new Date());
                        const isFuture = day > new Date();

                        return (
                            <div
                                key={day.toISOString()}
                                onClick={() => !isFuture && handleDateClick(day)}
                                className={`
                                    h-12 flex items-center justify-center rounded-lg text-sm font-medium
                                    ${att ? getStatusColor(att.status) : 'bg-gray-50 hover:bg-gray-100'}
                                    ${isToday ? 'ring-2 ring-primary-500' : ''}
                                    ${isFuture ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
                                `}
                                title={att ? `${att.status} on ${format(day, 'MMM dd')}` : 'Click to mark attendance'}
                            >
                                {format(day, 'd')}
                            </div>
                        );
                    })}
                </div>

                {/* Legend */}
                <div className="flex gap-4 justify-center mt-4 text-xs">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-500"></span> Present</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500"></span> Absent</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-500"></span> Leave</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-100"></span> No class</span>
                </div>
            </div>

            {/* Mark Attendance Dialog */}
            {showDialog && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="card w-full max-w-sm">
                        <h2 className="text-lg font-bold mb-4">Mark Attendance</h2>
                        <p className="text-sm text-gray-500 mb-4">
                            {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                        </p>
                        <div className="grid grid-cols-3 gap-2 mb-4">
                            {['present', 'absent', 'leave'].map(status => (
                                <button
                                    key={status}
                                    onClick={() => setMarkStatus(status)}
                                    className={`py-3 rounded-lg capitalize font-medium ${markStatus === status
                                            ? getStatusColor(status)
                                            : 'bg-gray-100 hover:bg-gray-200'
                                        }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setShowDialog(false)} className="btn btn-secondary">Cancel</button>
                            <button onClick={handleMarkAttendance} className="btn btn-primary">Save</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
