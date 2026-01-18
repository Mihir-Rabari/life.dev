import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collegeService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const tabConfig = {
    subjects: { icon: '📚', label: 'Subjects' },
    attendance: { icon: '✅', label: 'Attendance' },
    assignments: { icon: '📝', label: 'Assignments' }
};

export default function College() {
    const [tab, setTab] = useState('subjects');
    const [subjects, setSubjects] = useState([]);
    const [attendance, setAttendance] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [showDialog, setShowDialog] = useState(null);
    const [formData, setFormData] = useState({});

    useEffect(() => { fetchAll(); }, []);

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
            const payload = {
                subjectId: formData.subjectId,
                date: formData.date,
                status: formData.status === 'cancelled' ? 'leave' : formData.status
            };
            await collegeService.markAttendance(payload);
            toast.success('Attendance marked');
            setShowDialog(null);
            setFormData({});
            fetchAll();
        } catch (error) { toast.error('Failed'); }
    };

    const submitAssignment = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                title: formData.title,
                subjectId: formData.subjectId,
                dueDate: formData.dueDate,
                priority: formData.priority
            };
            await collegeService.createAssignment(payload);
            toast.success('Assignment added');
            setShowDialog(null);
            setFormData({});
            fetchAll();
        } catch (error) { toast.error('Failed'); }
    };

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="page-header">
                <div>
                    <h1 className="section-title">College Tracker</h1>
                    <p className="section-subtitle">Manage subjects, attendance, and assignments</p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-fit">
                {Object.entries(tabConfig).map(([key, { icon, label }]) => (
                    <button
                        key={key}
                        onClick={() => setTab(key)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all duration-200 ${tab === key
                                ? 'bg-white text-slate-800 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        <span>{icon}</span>
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            {/* Subjects Tab */}
            {tab === 'subjects' && (
                <div className="space-y-4">
                    <button onClick={() => { setShowDialog('subject'); setFormData({ name: '', code: '', faculty: '', targetAttendance: 75 }); }} className="btn btn-primary">
                        <span>+</span> Add Subject
                    </button>

                    {subjects.length === 0 ? (
                        <div className="card">
                            <div className="empty-state">
                                <span className="text-6xl mb-4 block">📚</span>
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
                                    <Link
                                        key={s._id}
                                        to={`/college/subjects/${s._id}`}
                                        className="card card-hover group"
                                    >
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
                                        <p className="text-sm text-slate-400 mb-3">👨‍🏫 {s.faculty}</p>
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
                <div className="space-y-4">
                    <button onClick={() => { setShowDialog('attendance'); setFormData({ subjectId: '', date: '', status: 'present' }); }} className="btn btn-primary">
                        <span>+</span> Mark Attendance
                    </button>

                    {attendance.length === 0 ? (
                        <div className="card">
                            <div className="empty-state">
                                <span className="text-6xl mb-4 block">✅</span>
                                <p className="empty-state-title">No attendance records</p>
                                <p className="empty-state-text">Start marking your attendance to track progress.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {attendance.map(a => {
                                const meetsTarget = a.percentage >= a.subject.targetAttendance;
                                const classesNeeded = Math.ceil((a.subject.targetAttendance * (a.total + 1) - a.present * 100) / (100 - a.subject.targetAttendance));

                                return (
                                    <Link key={a.subject._id} to={`/college/subjects/${a.subject._id}`} className="card card-hover">
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="font-semibold text-slate-800">{a.subject.name}</h3>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-2xl font-bold ${meetsTarget ? 'text-success-600' : 'text-danger-600'}`}>
                                                    {a.percentage}%
                                                </span>
                                                <span className="text-2xl">{meetsTarget ? '✅' : '⚠️'}</span>
                                            </div>
                                        </div>
                                        <div className="progress-bar mb-3">
                                            <div
                                                className={`progress-fill ${meetsTarget ? 'bg-success-500' : 'bg-danger-500'}`}
                                                style={{ width: `${Math.min(a.percentage, 100)}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-sm text-slate-500">
                                            <span>{a.present}/{a.total} classes attended</span>
                                            <span>Target: {a.subject.targetAttendance}%</span>
                                        </div>
                                        {!meetsTarget && classesNeeded > 0 && (
                                            <div className="mt-3 p-2 bg-warning-50 rounded-lg text-sm text-warning-700">
                                                📢 Attend {classesNeeded} more class{classesNeeded > 1 ? 'es' : ''} to reach target
                                            </div>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Assignments Tab */}
            {tab === 'assignments' && (
                <div className="space-y-4">
                    <button onClick={() => { setShowDialog('assignment'); setFormData({ title: '', subjectId: '', dueDate: '', priority: 'medium' }); }} className="btn btn-primary">
                        <span>+</span> Add Assignment
                    </button>

                    {assignments.length === 0 ? (
                        <div className="card">
                            <div className="empty-state">
                                <span className="text-6xl mb-4 block">📝</span>
                                <p className="empty-state-title">No assignments yet</p>
                                <p className="empty-state-text">Add your assignments to track due dates.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {assignments.map(a => {
                                const priorityConfig = {
                                    low: { badge: 'badge-neutral', icon: '🟢' },
                                    medium: { badge: 'badge-warning', icon: '🟡' },
                                    high: { badge: 'badge-danger', icon: '🔴' }
                                };
                                const statusConfig = {
                                    pending: { badge: 'badge-warning', icon: '⏳' },
                                    submitted: { badge: 'badge-success', icon: '✅' },
                                    graded: { badge: 'badge-info', icon: '📊' }
                                };
                                const priority = priorityConfig[a.priority] || priorityConfig.medium;
                                const status = statusConfig[a.status] || statusConfig.pending;

                                return (
                                    <div key={a._id} className="card card-hover">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <h3 className="font-semibold text-slate-800">{a.title}</h3>
                                                <p className="text-sm text-slate-500 mt-1">{a.subject?.name}</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <span className={`badge ${priority.badge}`}>{priority.icon} {a.priority}</span>
                                                <span className={`badge ${status.badge}`}>{status.icon} {a.status}</span>
                                            </div>
                                        </div>
                                        <div className="mt-3 flex items-center text-sm text-slate-500">
                                            <span>📅 Due: {format(new Date(a.dueDate), 'MMM dd, yyyy')}</span>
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
                    <form onSubmit={showDialog === 'subject' ? submitSubject : showDialog === 'attendance' ? submitAttendance : submitAssignment} className="dialog-content">
                        <div className="dialog-header">
                            <h2 className="text-lg font-bold text-slate-800">
                                {showDialog === 'subject' && '📚 Add Subject'}
                                {showDialog === 'attendance' && '✅ Mark Attendance'}
                                {showDialog === 'assignment' && '📝 Add Assignment'}
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">Fill in the details below</p>
                        </div>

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
                                            <label className="label">Target Attendance (%)</label>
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
                                        <select className="input" value={formData.subjectId || ''} onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })} required>
                                            <option value="">Select Subject</option>
                                            {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="label">Date *</label>
                                        <input type="date" className="input" value={formData.date || ''} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="label">Status</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {[
                                                { value: 'present', label: 'Present', icon: '✅', color: 'bg-success-50 border-success-200 text-success-700' },
                                                { value: 'absent', label: 'Absent', icon: '❌', color: 'bg-danger-50 border-danger-200 text-danger-700' },
                                                { value: 'leave', label: 'Leave', icon: '📅', color: 'bg-warning-50 border-warning-200 text-warning-700' }
                                            ].map(opt => (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => setFormData({ ...formData, status: opt.value })}
                                                    className={`py-3 rounded-xl border-2 font-medium transition-all ${formData.status === opt.value
                                                            ? opt.color + ' border-opacity-100'
                                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                                        }`}
                                                >
                                                    <span className="text-xl block mb-1">{opt.icon}</span>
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
                                                <option value="low">🟢 Low</option>
                                                <option value="medium">🟡 Medium</option>
                                                <option value="high">🔴 High</option>
                                            </select>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <div className="dialog-footer">
                            <button type="button" onClick={() => setShowDialog(null)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Save</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
