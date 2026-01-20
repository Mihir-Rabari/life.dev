import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collegeService, leaveService } from '../services/dataServices';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, getDay, addMonths, subMonths, isWithinInterval, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import {
    GraduationCap, BookOpen, CheckCircle, ClipboardList, Plus, ChevronLeft,
    ChevronRight, X, XCircle, Clock, AlertTriangle, Trash2, Check, User,
    TrendingUp, Target, Calendar, Save, Loader2, Building2, Filter
} from 'lucide-react';

const tabConfig = [
    { key: 'subjects', icon: BookOpen, label: 'Subjects' },
    { key: 'attendance', icon: CheckCircle, label: 'Attendance' },
    { key: 'assignments', icon: ClipboardList, label: 'Assignments' }
];

export default function College() {
    const [tab, setTab] = useState('subjects');
    const [subjects, setSubjects] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [calendarData, setCalendarData] = useState({});
    const [holidays, setHolidays] = useState([]);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedSubjects, setSelectedSubjects] = useState([]);
    const [selectedRecords, setSelectedRecords] = useState([]);
    const [showDialog, setShowDialog] = useState(null);
    const [formData, setFormData] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchAll(); }, []);
    useEffect(() => { if (tab === 'attendance') { fetchCalendar(); fetchHolidays(); } }, [currentMonth, tab]);

    const fetchAll = async () => {
        try {
            const [subRes, attRes, assRes] = await Promise.all([
                collegeService.getSubjects(),
                collegeService.getAttendanceStats(),
                collegeService.getAssignments()
            ]);
            setSubjects(subRes.data.data);
            setAttendance(attRes.data.data || []);
            setAssignments(assRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch data');
        } finally {
            setLoading(false);
        }
    };

    const fetchCalendar = async () => {
        try {
            const res = await collegeService.getAttendanceCalendar(
                currentMonth.getFullYear(),
                currentMonth.getMonth() + 1
            );
            setCalendarData(res.data.data);
        } catch (error) {
            console.error('Failed to fetch calendar data');
        }
    };

    const fetchHolidays = async () => {
        try {
            const res = await leaveService.getAll();
            // Filter holidays for current month
            const monthStart = startOfMonth(currentMonth);
            const monthEnd = endOfMonth(currentMonth);
            const holidayLeaves = res.data.data.filter(l =>
                l.type === 'holiday' &&
                isWithinInterval(parseISO(l.startDate), { start: monthStart, end: monthEnd })
            );
            setHolidays(holidayLeaves);
        } catch (error) {
            console.error('Failed to fetch holidays');
        }
    };

    const submitSubject = async (e) => {
        e.preventDefault();
        try {
            await collegeService.createSubject(formData);
            toast.success('Subject added');
            setShowDialog(null);
            setFormData({});
            fetchAll();
        } catch (error) { toast.error('Failed'); }
    };

    const submitAttendance = async (e) => {
        e.preventDefault();
        try {
            if (formData._id) {
                await collegeService.updateAttendance(formData._id, { status: formData.status });
            } else {
                await collegeService.markAttendance({
                    subjectId: formData.subjectId,
                    date: formData.date,
                    status: formData.status
                });
            }
            toast.success('Attendance saved');
            setShowDialog(null);
            setFormData({});
            fetchAll();
            fetchCalendar();
        } catch (error) { toast.error('Failed'); }
    };

    const handleDeleteAttendance = async (id) => {
        if (!confirm('Delete this attendance record?')) return;
        try {
            await collegeService.deleteAttendance(id);
            toast.success('Deleted');
            fetchAll();
            fetchCalendar();
            setSelectedDate(null);
        } catch (error) { toast.error('Failed'); }
    };

    const handleBulkDelete = async () => {
        if (selectedRecords.length === 0) return;
        if (!confirm(`Delete ${selectedRecords.length} attendance records?`)) return;
        try {
            await collegeService.bulkDeleteAttendance(selectedRecords);
            toast.success(`Deleted ${selectedRecords.length} records`);
            setSelectedRecords([]);
            fetchAll();
            fetchCalendar();
        } catch (error) { toast.error('Failed'); }
    };

    const submitAssignment = async (e) => {
        e.preventDefault();
        try {
            await collegeService.createAssignment({
                title: formData.title,
                subjectId: formData.subjectId,
                dueDate: formData.dueDate,
                priority: formData.priority
            });
            toast.success('Assignment added');
            setShowDialog(null);
            setFormData({});
            fetchAll();
        } catch (error) { toast.error('Failed'); }
    };

    const toggleSubjectFilter = (subjectId) => {
        setSelectedSubjects(prev =>
            prev.includes(subjectId)
                ? prev.filter(id => id !== subjectId)
                : [...prev, subjectId]
        );
    };

    // Calendar helpers
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDayOfWeek = getDay(monthStart);

    // Check if date has holiday
    const hasHoliday = (dateStr) => {
        return holidays.some(h => {
            const start = h.startDate.split('T')[0];
            const end = h.endDate.split('T')[0];
            return dateStr >= start && dateStr <= end;
        });
    };

    // Filter calendar data by selected subjects
    const getFilteredRecords = (dateStr) => {
        const records = calendarData[dateStr] || [];
        if (selectedSubjects.length === 0) return records;
        return records.filter(r => selectedSubjects.includes(r.subject._id));
    };

    // Green to Red heatmap gradient
    const getDateHeatmapColor = (dateStr) => {
        const records = getFilteredRecords(dateStr);
        if (!records || records.length === 0) return 'bg-slate-100 hover:bg-slate-200';

        const present = records.filter(r => r.status === 'present').length;
        const total = records.length;
        const ratio = present / total;

        // Gradient from green (100%) to red (0%)
        if (ratio === 1) return 'bg-green-400 hover:bg-green-500 text-white';
        if (ratio >= 0.8) return 'bg-green-300 hover:bg-green-400';
        if (ratio >= 0.6) return 'bg-yellow-300 hover:bg-yellow-400';
        if (ratio >= 0.4) return 'bg-orange-300 hover:bg-orange-400';
        if (ratio >= 0.2) return 'bg-orange-400 hover:bg-orange-500';
        return 'bg-red-400 hover:bg-red-500 text-white';
    };

    // Calculate classes needed to reach target
    const getClassesNeeded = (present, total, target) => {
        if (total === 0) return 0;
        const currentPercentage = (present / total) * 100;
        if (currentPercentage >= target) return 0;

        const needed = Math.ceil(((target * total / 100) - present) / (1 - target / 100));
        return Math.max(0, needed);
    };

    // Get filtered attendance stats
    const getFilteredStats = () => {
        if (selectedSubjects.length === 0) return attendance;
        return attendance.filter(a => selectedSubjects.includes(a.subject._id));
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="skeleton-title w-48"></div>
                <div className="skeleton-card"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title flex items-center gap-2">
                        <GraduationCap className="w-7 h-7 text-primary-500" />
                        College Tracker
                    </h1>
                    <p className="section-subtitle">Manage subjects, attendance, and assignments</p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
                {tabConfig.map(({ key, icon: Icon, label }) => (
                    <button
                        key={key}
                        onClick={() => setTab(key)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all duration-200 ${tab === key
                            ? 'bg-white text-primary-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        <Icon className="w-4 h-4" />
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            {/* Subjects Tab */}
            {tab === 'subjects' && (
                <div className="space-y-4">
                    <button onClick={() => { setShowDialog('subject'); setFormData({ name: '', code: '', faculty: '', targetAttendance: 75 }); }} className="btn btn-primary">
                        <Plus className="w-4 h-4" /> Add Subject
                    </button>

                    {subjects.length === 0 ? (
                        <div className="card">
                            <div className="empty-state">
                                <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                <p className="empty-state-title">No subjects yet</p>
                                <p className="empty-state-text">Add your subjects to start tracking attendance.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {subjects.map(s => {
                                const att = attendance.find(a => a.subject._id === s._id);
                                const percentage = att?.percentage || 0;
                                const meetsTarget = percentage >= s.targetAttendance;

                                return (
                                    <Link key={s._id} to={`/college/subjects/${s._id}`} className="card card-hover group">
                                        <div className="flex items-start justify-between mb-3">
                                            <div>
                                                <h3 className="font-semibold text-slate-800 group-hover:text-primary-600 transition-colors">
                                                    {s.name}
                                                </h3>
                                                <p className="text-sm text-slate-500">{s.code}</p>
                                            </div>
                                            <span className={`text-2xl font-bold ${meetsTarget ? 'text-success-600' : 'text-danger-600'}`}>
                                                {percentage}%
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-400 mb-3 flex items-center gap-1">
                                            <User className="w-3 h-3" /> {s.faculty}
                                        </p>
                                        <div className="progress-bar mb-2">
                                            <div
                                                className={`progress-fill ${meetsTarget ? 'bg-success-500' : 'bg-danger-500'}`}
                                                style={{ width: `${Math.min(percentage, 100)}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-xs text-slate-400">
                                            <span>{att?.present || 0}/{att?.total || 0} classes</span>
                                            <span>Target: {s.targetAttendance}%</span>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Attendance Tab */}
            {tab === 'attendance' && (
                <div className="space-y-6">
                    {/* Actions Bar */}
                    <div className="flex flex-wrap gap-3">
                        <button onClick={() => { setShowDialog('attendance'); setFormData({ subjectId: '', date: format(new Date(), 'yyyy-MM-dd'), status: 'present' }); }} className="btn btn-primary">
                            <Plus className="w-4 h-4" /> Mark Attendance
                        </button>
                        {selectedRecords.length > 0 && (
                            <button onClick={handleBulkDelete} className="btn btn-danger">
                                <Trash2 className="w-4 h-4" /> Delete ({selectedRecords.length})
                            </button>
                        )}
                    </div>

                    {/* Subject Filters */}
                    {subjects.length > 0 && (
                        <div className="card">
                            <h4 className="text-sm font-medium text-slate-600 mb-3 flex items-center gap-2">
                                <Filter className="w-4 h-4" /> Filter by Subject
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {subjects.map(s => {
                                    const isSelected = selectedSubjects.includes(s._id);
                                    const att = attendance.find(a => a.subject._id === s._id);
                                    return (
                                        <button
                                            key={s._id}
                                            onClick={() => toggleSubjectFilter(s._id)}
                                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${isSelected
                                                    ? 'bg-primary-500 text-white'
                                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }`}
                                        >
                                            <span>{s.name}</span>
                                            <span className={`text-xs ${isSelected ? 'text-primary-100' : 'text-slate-400'}`}>
                                                {att?.percentage || 0}%
                                            </span>
                                        </button>
                                    );
                                })}
                                {selectedSubjects.length > 0 && (
                                    <button
                                        onClick={() => setSelectedSubjects([])}
                                        className="px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-200 text-slate-600 hover:bg-slate-300"
                                    >
                                        Clear All
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="grid gap-6 lg:grid-cols-3">
                        {/* Calendar */}
                        <div className="card lg:col-span-2">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                                    <Calendar className="w-5 h-5 text-primary-500" /> Attendance Calendar
                                </h3>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-lg">
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                    <span className="font-medium text-slate-700 min-w-[140px] text-center">
                                        {format(currentMonth, 'MMMM yyyy')}
                                    </span>
                                    <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-lg">
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Legend */}
                            <div className="flex flex-wrap gap-3 mb-4 text-xs">
                                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-green-400"></div> 100%</div>
                                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-green-300"></div> 80%+</div>
                                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-yellow-300"></div> 60%+</div>
                                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-orange-300"></div> 40%+</div>
                                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-red-400"></div> &lt;40%</div>
                                <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-slate-100 ring-2 ring-success-500"></div> Holiday</div>
                            </div>

                            {/* Calendar Grid */}
                            <div className="grid grid-cols-7 gap-1">
                                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                                    <div key={day} className="text-center text-xs font-medium text-slate-400 py-2">
                                        {day}
                                    </div>
                                ))}
                                {/* Empty cells for start of month */}
                                {Array.from({ length: startDayOfWeek }).map((_, i) => (
                                    <div key={`empty-${i}`} className="aspect-square"></div>
                                ))}
                                {/* Calendar days */}
                                {calendarDays.map(day => {
                                    const dateStr = format(day, 'yyyy-MM-dd');
                                    const records = getFilteredRecords(dateStr);
                                    const hasRecords = records.length > 0;
                                    const isSelected = selectedDate === dateStr;
                                    const isHoliday = hasHoliday(dateStr);

                                    return (
                                        <button
                                            key={dateStr}
                                            onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                                            className={`aspect-square rounded-lg text-sm font-medium transition-all flex flex-col items-center justify-center relative
                                                ${isToday(day) ? 'ring-2 ring-primary-500 ring-offset-1' : ''}
                                                ${isSelected ? 'ring-2 ring-primary-500 bg-primary-100' : getDateHeatmapColor(dateStr)}
                                                ${isHoliday ? 'ring-2 ring-success-500' : ''}
                                            `}
                                        >
                                            <span>{format(day, 'd')}</span>
                                            {hasRecords && (
                                                <span className="text-[9px] opacity-70">{records.length}</span>
                                            )}
                                            {isHoliday && (
                                                <div className="absolute top-0.5 right-0.5 w-2 h-2 bg-success-500 rounded-full"></div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Day Detail / Stats Panel */}
                        <div className="card">
                            {selectedDate ? (
                                <>
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="font-semibold text-slate-800 text-sm">
                                            {format(new Date(selectedDate), 'EEE, MMM d')}
                                        </h3>
                                        <button onClick={() => setSelectedDate(null)} className="text-slate-400 hover:text-slate-600">
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {hasHoliday(selectedDate) && (
                                        <div className="mb-3 p-2 bg-success-50 rounded-lg text-sm text-success-700 flex items-center gap-2">
                                            <Building2 className="w-4 h-4" />
                                            Holiday
                                        </div>
                                    )}

                                    {getFilteredRecords(selectedDate).length > 0 ? (
                                        <div className="space-y-2 max-h-80 overflow-y-auto">
                                            {getFilteredRecords(selectedDate).map(record => (
                                                <div key={record._id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-sm">
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedRecords.includes(record._id)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedRecords([...selectedRecords, record._id]);
                                                                } else {
                                                                    setSelectedRecords(selectedRecords.filter(id => id !== record._id));
                                                                }
                                                            }}
                                                            className="w-3 h-3 rounded"
                                                        />
                                                        <div className={`p-1 rounded ${record.status === 'present' ? 'bg-success-100' :
                                                                record.status === 'absent' ? 'bg-danger-100' : 'bg-warning-100'
                                                            }`}>
                                                            {record.status === 'present' ? <CheckCircle className="w-3 h-3 text-success-600" /> :
                                                                record.status === 'absent' ? <XCircle className="w-3 h-3 text-danger-600" /> :
                                                                    <Clock className="w-3 h-3 text-warning-600" />}
                                                        </div>
                                                        <span className="font-medium text-slate-700 truncate max-w-[100px]">{record.subject.name}</span>
                                                    </div>
                                                    <div className="flex gap-1">
                                                        <button
                                                            onClick={() => {
                                                                setFormData({
                                                                    _id: record._id,
                                                                    subjectId: record.subject._id,
                                                                    date: selectedDate,
                                                                    status: record.status
                                                                });
                                                                setShowDialog('attendance');
                                                            }}
                                                            className="p-1 text-slate-400 hover:text-primary-500"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteAttendance(record._id)}
                                                            className="p-1 text-slate-400 hover:text-danger-500"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-4">
                                            <p className="text-slate-400 text-sm mb-3">No records</p>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => {
                                            setFormData({ subjectId: '', date: selectedDate, status: 'present' });
                                            setShowDialog('attendance');
                                        }}
                                        className="btn btn-secondary btn-sm w-full mt-3"
                                    >
                                        <Plus className="w-3 h-3" /> Add
                                    </button>
                                </>
                            ) : (
                                <>
                                    <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2 text-sm">
                                        <TrendingUp className="w-4 h-4 text-primary-500" /> Stats
                                    </h3>
                                    {getFilteredStats().length === 0 ? (
                                        <div className="text-center py-4">
                                            <p className="text-slate-400 text-sm">No records</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2 max-h-96 overflow-y-auto">
                                            {getFilteredStats().map(a => {
                                                const meetsTarget = a.percentage >= a.subject.targetAttendance;
                                                const classesNeeded = getClassesNeeded(a.present, a.total, a.subject.targetAttendance);

                                                return (
                                                    <div key={a.subject._id} className="p-2 bg-slate-50 rounded-lg">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="font-medium text-slate-700 text-sm truncate max-w-[120px]">{a.subject.name}</span>
                                                            <span className={`text-sm font-bold ${meetsTarget ? 'text-success-600' : 'text-danger-600'}`}>
                                                                {a.percentage}%
                                                            </span>
                                                        </div>
                                                        <div className="progress-bar h-1 mb-1">
                                                            <div
                                                                className={`progress-fill ${meetsTarget ? 'bg-success-500' : 'bg-danger-500'}`}
                                                                style={{ width: `${Math.min(a.percentage, 100)}%` }}
                                                            />
                                                        </div>
                                                        <div className="text-xs text-slate-400">
                                                            {a.present}/{a.total} • Target: {a.subject.targetAttendance}%
                                                        </div>
                                                        {!meetsTarget && classesNeeded > 0 && (
                                                            <div className="mt-1 text-xs text-warning-600 flex items-center gap-1">
                                                                <AlertTriangle className="w-3 h-3" />
                                                                Need {classesNeeded} more
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Assignments Tab */}
            {tab === 'assignments' && (
                <div className="space-y-4">
                    <button onClick={() => { setShowDialog('assignment'); setFormData({ title: '', subjectId: '', dueDate: '', priority: 'medium' }); }} className="btn btn-primary">
                        <Plus className="w-4 h-4" /> Add Assignment
                    </button>

                    {assignments.length === 0 ? (
                        <div className="card">
                            <div className="empty-state">
                                <ClipboardList className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                <p className="empty-state-title">No assignments yet</p>
                                <p className="empty-state-text">Add your assignments to track due dates.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {assignments.map(a => {
                                const priorityConfig = {
                                    low: { badge: 'badge-info', icon: Target, color: 'text-info-600' },
                                    medium: { badge: 'badge-warning', icon: Target, color: 'text-warning-600' },
                                    high: { badge: 'badge-danger', icon: Target, color: 'text-danger-600' }
                                };
                                const statusConfig = {
                                    pending: { badge: 'badge-warning', icon: Clock },
                                    submitted: { badge: 'badge-success', icon: CheckCircle },
                                    graded: { badge: 'badge-info', icon: Check }
                                };
                                const priority = priorityConfig[a.priority] || priorityConfig.medium;
                                const status = statusConfig[a.status] || statusConfig.pending;
                                const PriorityIcon = priority.icon;
                                const StatusIcon = status.icon;

                                return (
                                    <div key={a._id} className="card card-hover">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <h3 className="font-semibold text-slate-800">{a.title}</h3>
                                                <p className="text-sm text-slate-500 mt-1">{a.subject?.name}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <span className={`badge ${priority.badge} flex items-center gap-1`}>
                                                    <PriorityIcon className="w-3 h-3" /> {a.priority}
                                                </span>
                                                <span className={`badge ${status.badge} flex items-center gap-1`}>
                                                    <StatusIcon className="w-3 h-3" /> {a.status}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex items-center text-sm text-slate-500">
                                            <Calendar className="w-4 h-4 mr-1" />
                                            Due: {format(new Date(a.dueDate), 'MMM dd, yyyy')}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Dialogs */}
            {showDialog && (
                <div className="dialog-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowDialog(null); }}>
                    <div className="dialog-content max-w-md">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                {showDialog === 'subject' && <><BookOpen className="w-5 h-5 text-primary-500" /> Add Subject</>}
                                {showDialog === 'attendance' && <><CheckCircle className="w-5 h-5 text-primary-500" /> {formData._id ? 'Edit' : 'Mark'} Attendance</>}
                                {showDialog === 'assignment' && <><ClipboardList className="w-5 h-5 text-primary-500" /> Add Assignment</>}
                            </h2>
                            <button onClick={() => setShowDialog(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={showDialog === 'subject' ? submitSubject : showDialog === 'attendance' ? submitAttendance : submitAssignment}>
                            <div className="dialog-body space-y-4">
                                {showDialog === 'subject' && (
                                    <>
                                        <div>
                                            <label className="label">Subject Name *</label>
                                            <input className="input" placeholder="e.g., Database Management" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="label">Code</label>
                                                <input className="input" placeholder="e.g., CS301" value={formData.code || ''} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                                            </div>
                                            <div>
                                                <label className="label">Target (%)</label>
                                                <input type="number" className="input" placeholder="75" value={formData.targetAttendance || 75} onChange={(e) => setFormData({ ...formData, targetAttendance: parseInt(e.target.value) })} />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="label">Faculty</label>
                                            <input className="input" placeholder="e.g., Prof. Smith" value={formData.faculty || ''} onChange={(e) => setFormData({ ...formData, faculty: e.target.value })} />
                                        </div>
                                    </>
                                )}
                                {showDialog === 'attendance' && (
                                    <>
                                        <div>
                                            <label className="label">Subject *</label>
                                            <select
                                                className="input"
                                                value={formData.subjectId || ''}
                                                onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                                                required
                                                disabled={!!formData._id}
                                            >
                                                <option value="">Select Subject</option>
                                                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="label">Date *</label>
                                            <input
                                                type="date"
                                                className="input"
                                                value={formData.date || ''}
                                                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                                required
                                                disabled={!!formData._id}
                                            />
                                        </div>
                                        <div>
                                            <label className="label">Status</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {[
                                                    { value: 'present', label: 'Present', icon: CheckCircle, color: 'bg-success-50 border-success-300 text-success-700' },
                                                    { value: 'absent', label: 'Absent', icon: XCircle, color: 'bg-danger-50 border-danger-300 text-danger-700' },
                                                    { value: 'leave', label: 'Leave', icon: Clock, color: 'bg-warning-50 border-warning-300 text-warning-700' }
                                                ].map(opt => (
                                                    <button
                                                        key={opt.value}
                                                        type="button"
                                                        onClick={() => setFormData({ ...formData, status: opt.value })}
                                                        className={`py-3 rounded-xl border-2 font-medium transition-all flex flex-col items-center gap-1 ${formData.status === opt.value
                                                            ? opt.color + ' ring-2 ring-primary-200'
                                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                                            }`}
                                                    >
                                                        <opt.icon className="w-5 h-5" />
                                                        <span className="text-sm">{opt.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </>
                                )}
                                {showDialog === 'assignment' && (
                                    <>
                                        <div>
                                            <label className="label">Title *</label>
                                            <input className="input" placeholder="e.g., Lab Report 3" value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                                        </div>
                                        <div>
                                            <label className="label">Subject *</label>
                                            <select className="input" value={formData.subjectId || ''} onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })} required>
                                                <option value="">Select Subject</option>
                                                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="label">Due Date *</label>
                                                <input type="date" className="input" value={formData.dueDate || ''} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} required />
                                            </div>
                                            <div>
                                                <label className="label">Priority</label>
                                                <select className="input" value={formData.priority || 'medium'} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                                                    <option value="low">Low</option>
                                                    <option value="medium">Medium</option>
                                                    <option value="high">High</option>
                                                </select>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="dialog-footer">
                                <button type="button" onClick={() => setShowDialog(null)} className="btn btn-secondary">Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    <Save className="w-4 h-4" /> Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
