import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService, leaveService, collegeService } from '../services/dataServices';
import {
    format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, getDay,
    addMonths, subMonths, parseISO, isWithinInterval, isSameDay, startOfWeek, endOfWeek
} from 'date-fns';
import toast from 'react-hot-toast';
import {
    Calendar as CalendarIcon, ChevronLeft, ChevronRight, Trophy, HeartPulse,
    Palmtree, User, FileText, Building2, ClipboardList, GraduationCap,
    Target, Plus, ArrowRight, Clock, CheckCircle
} from 'lucide-react';

const eventTypeConfig = {
    hackathon: { icon: Trophy, color: 'bg-primary-100 text-primary-700 border-primary-300' },
    leave: { icon: Palmtree, color: 'bg-info-100 text-info-700 border-info-300' },
    holiday: { icon: Building2, color: 'bg-success-100 text-success-700 border-success-300' },
    assignment: { icon: ClipboardList, color: 'bg-warning-100 text-warning-700 border-warning-300' },
    sick: { icon: HeartPulse, color: 'bg-danger-100 text-danger-700 border-danger-300' }
};

export default function CalendarPage() {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [events, setEvents] = useState([]);
    const [selectedDate, setSelectedDate] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchEvents();
    }, [currentMonth]);

    const fetchEvents = async () => {
        try {
            const [hackathonsRes, leavesRes, assignmentsRes] = await Promise.all([
                hackathonService.getAll(),
                leaveService.getAll(),
                collegeService.getAssignments()
            ]);

            const monthStart = startOfMonth(currentMonth);
            const monthEnd = endOfMonth(currentMonth);

            const allEvents = [];

            // Hackathons
            hackathonsRes.data.data.forEach(h => {
                const start = parseISO(h.startDate);
                const end = parseISO(h.endDate);
                if (isWithinInterval(start, { start: monthStart, end: monthEnd }) ||
                    isWithinInterval(end, { start: monthStart, end: monthEnd })) {
                    allEvents.push({
                        id: h._id,
                        type: 'hackathon',
                        title: h.name,
                        startDate: h.startDate,
                        endDate: h.endDate,
                        status: h.status,
                        link: `/hackathons/${h._id}/view`
                    });
                }
            });

            // Leaves
            leavesRes.data.data.forEach(l => {
                const start = parseISO(l.startDate);
                const end = parseISO(l.endDate);
                if (isWithinInterval(start, { start: monthStart, end: monthEnd }) ||
                    isWithinInterval(end, { start: monthStart, end: monthEnd })) {
                    allEvents.push({
                        id: l._id,
                        type: l.type === 'holiday' ? 'holiday' : l.type === 'sick' ? 'sick' : 'leave',
                        title: l.type === 'holiday' ? `Holiday: ${l.reason}` : `${l.type} Leave`,
                        startDate: l.startDate,
                        endDate: l.endDate,
                        reason: l.reason,
                        status: l.status,
                        link: `/leaves/${l._id}`
                    });
                }
            });

            // Assignments (due dates)
            assignmentsRes.data.data.forEach(a => {
                const due = parseISO(a.dueDate);
                if (isWithinInterval(due, { start: monthStart, end: monthEnd })) {
                    allEvents.push({
                        id: a._id,
                        type: 'assignment',
                        title: a.title,
                        startDate: a.dueDate,
                        endDate: a.dueDate,
                        status: a.status,
                        subject: a.subject?.name
                    });
                }
            });

            setEvents(allEvents);
        } catch (error) {
            toast.error('Failed to fetch events');
        } finally {
            setLoading(false);
        }
    };

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDayOfWeek = getDay(monthStart);

    const getEventsForDate = (date) => {
        const dateStr = format(date, 'yyyy-MM-dd');
        return events.filter(e => {
            const start = e.startDate.split('T')[0];
            const end = e.endDate.split('T')[0];
            return dateStr >= start && dateStr <= end;
        });
    };

    const getDateColor = (date) => {
        const dayEvents = getEventsForDate(date);
        if (dayEvents.length === 0) return 'bg-white hover:bg-slate-50';

        const hasHackathon = dayEvents.some(e => e.type === 'hackathon');
        const hasHoliday = dayEvents.some(e => e.type === 'holiday');
        const hasLeave = dayEvents.some(e => e.type === 'leave' || e.type === 'sick');
        const hasAssignment = dayEvents.some(e => e.type === 'assignment');

        if (hasHackathon) return 'bg-primary-50 hover:bg-primary-100';
        if (hasHoliday) return 'bg-success-50 hover:bg-success-100';
        if (hasLeave) return 'bg-info-50 hover:bg-info-100';
        if (hasAssignment) return 'bg-warning-50 hover:bg-warning-100';
        return 'bg-slate-50 hover:bg-slate-100';
    };

    const selectedDateEvents = selectedDate ? getEventsForDate(new Date(selectedDate)) : [];

    // Get upcoming events (next 7 days)
    const today = new Date();
    const upcomingEvents = events.filter(e => {
        const start = parseISO(e.startDate);
        const daysUntil = Math.ceil((start - today) / (1000 * 60 * 60 * 24));
        return daysUntil >= 0 && daysUntil <= 7;
    }).sort((a, b) => new Date(a.startDate) - new Date(b.startDate)).slice(0, 5);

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
                        <CalendarIcon className="w-7 h-7 text-primary-500" />
                        Calendar
                    </h1>
                    <p className="section-subtitle">Your unified timeline for all events</p>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-4">
                {/* Main Calendar */}
                <div className="card lg:col-span-3">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-lg">
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <h2 className="font-bold text-xl text-slate-800 min-w-[180px] text-center">
                                {format(currentMonth, 'MMMM yyyy')}
                            </h2>
                            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-lg">
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                        <button onClick={() => setCurrentMonth(new Date())} className="btn btn-secondary btn-sm">
                            Today
                        </button>
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap gap-3 mb-4 text-xs">
                        <div className="flex items-center gap-1"><Trophy className="w-3 h-3 text-primary-600" /> Hackathon</div>
                        <div className="flex items-center gap-1"><Building2 className="w-3 h-3 text-success-600" /> Holiday</div>
                        <div className="flex items-center gap-1"><Palmtree className="w-3 h-3 text-info-600" /> Leave</div>
                        <div className="flex items-center gap-1"><ClipboardList className="w-3 h-3 text-warning-600" /> Assignment</div>
                    </div>

                    {/* Calendar Grid */}
                    <div className="grid grid-cols-7 gap-1">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                            <div key={day} className="text-center text-sm font-medium text-slate-500 py-3 border-b">
                                {day}
                            </div>
                        ))}
                        {Array.from({ length: startDayOfWeek }).map((_, i) => (
                            <div key={`empty-${i}`} className="min-h-[100px] bg-slate-50"></div>
                        ))}
                        {calendarDays.map(day => {
                            const dateStr = format(day, 'yyyy-MM-dd');
                            const dayEvents = getEventsForDate(day);
                            const isSelected = selectedDate === dateStr;

                            return (
                                <button
                                    key={dateStr}
                                    onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                                    className={`min-h-[100px] p-2 text-left border transition-all flex flex-col
                                        ${isToday(day) ? 'ring-2 ring-primary-500 ring-inset' : 'border-slate-100'}
                                        ${isSelected ? 'bg-primary-50 border-primary-300' : getDateColor(day)}
                                    `}
                                >
                                    <span className={`text-sm font-medium mb-1 ${isToday(day) ? 'text-primary-600' : 'text-slate-700'}`}>
                                        {format(day, 'd')}
                                    </span>
                                    <div className="flex-1 space-y-1 overflow-hidden">
                                        {dayEvents.slice(0, 3).map(event => {
                                            const config = eventTypeConfig[event.type] || eventTypeConfig.leave;
                                            const Icon = config.icon;
                                            return (
                                                <div key={event.id} className={`text-[10px] px-1 py-0.5 rounded truncate flex items-center gap-1 ${config.color}`}>
                                                    <Icon className="w-2 h-2 flex-shrink-0" />
                                                    <span className="truncate">{event.title}</span>
                                                </div>
                                            );
                                        })}
                                        {dayEvents.length > 3 && (
                                            <div className="text-[10px] text-slate-500 px-1">
                                                +{dayEvents.length - 3} more
                                            </div>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-4">
                    {/* Selected Date Details */}
                    {selectedDate && (
                        <div className="card">
                            <h3 className="font-semibold text-slate-800 mb-3">
                                {format(new Date(selectedDate), 'EEEE, MMMM d')}
                            </h3>
                            {selectedDateEvents.length === 0 ? (
                                <p className="text-slate-400 text-sm">No events</p>
                            ) : (
                                <div className="space-y-2">
                                    {selectedDateEvents.map(event => {
                                        const config = eventTypeConfig[event.type] || eventTypeConfig.leave;
                                        const Icon = config.icon;
                                        return (
                                            <div key={event.id} className={`p-3 rounded-lg border ${config.color}`}>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <Icon className="w-4 h-4" />
                                                    <span className="font-medium text-sm">{event.title}</span>
                                                </div>
                                                {event.subject && (
                                                    <p className="text-xs opacity-70">{event.subject}</p>
                                                )}
                                                {event.reason && (
                                                    <p className="text-xs opacity-70">{event.reason}</p>
                                                )}
                                                {event.link && (
                                                    <Link to={event.link} className="text-xs underline mt-1 inline-block">
                                                        View details
                                                    </Link>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Upcoming Events */}
                    <div className="card">
                        <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-primary-500" /> Upcoming
                        </h3>
                        {upcomingEvents.length === 0 ? (
                            <p className="text-slate-400 text-sm">No upcoming events</p>
                        ) : (
                            <div className="space-y-2">
                                {upcomingEvents.map(event => {
                                    const config = eventTypeConfig[event.type] || eventTypeConfig.leave;
                                    const Icon = config.icon;
                                    const daysUntil = Math.ceil((parseISO(event.startDate) - today) / (1000 * 60 * 60 * 24));
                                    return (
                                        <div key={event.id} className="flex items-center gap-3 p-2 bg-slate-50 rounded-lg">
                                            <div className={`p-2 rounded-lg ${config.color}`}>
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-sm text-slate-700 truncate">{event.title}</p>
                                                <p className="text-xs text-slate-400">
                                                    {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Quick Actions */}
                    <div className="card">
                        <h3 className="font-semibold text-slate-800 mb-3">Quick Add</h3>
                        <div className="space-y-2">
                            <Link to="/hackathons/new" className="flex items-center gap-2 p-2 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-colors">
                                <Trophy className="w-4 h-4" />
                                <span className="text-sm">Hackathon</span>
                            </Link>
                            <Link to="/leaves/new" className="flex items-center gap-2 p-2 bg-info-50 text-info-700 rounded-lg hover:bg-info-100 transition-colors">
                                <Palmtree className="w-4 h-4" />
                                <span className="text-sm">Leave / Holiday</span>
                            </Link>
                            <Link to="/college" className="flex items-center gap-2 p-2 bg-warning-50 text-warning-700 rounded-lg hover:bg-warning-100 transition-colors">
                                <GraduationCap className="w-4 h-4" />
                                <span className="text-sm">Attendance</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
