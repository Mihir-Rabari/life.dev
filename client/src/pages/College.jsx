import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collegeService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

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
            // Map 'subject' to 'subjectId' for server and fix 'cancelled' to 'leave'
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
            // Map 'subject' to 'subjectId' for server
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
        <div>
            <h1 className="text-2xl font-bold mb-6">College Tracker</h1>

            <div className="flex gap-2 mb-6">
                {['subjects', 'attendance', 'assignments'].map(t => (
                    <button key={t} onClick={() => setTab(t)} className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'}`}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                ))}
            </div>

            {tab === 'subjects' && (
                <div>
                    <button onClick={() => { setShowDialog('subject'); setFormData({ name: '', code: '', faculty: '', targetAttendance: 75 }); }} className="btn btn-primary mb-4">+ Add Subject</button>
                    <div className="grid gap-2">
                        {subjects.map(s => (
                            <Link key={s._id} to={`/college/subjects/${s._id}`} className="card flex justify-between hover:border-primary-500 transition-colors">
                                <div>
                                    <p className="font-medium text-primary-600 hover:underline">{s.name}</p>
                                    <p className="text-sm text-gray-500">{s.code} • {s.faculty}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-sm">Target: {s.targetAttendance}%</span>
                                    <p className="text-xs text-gray-400">Click to view →</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'attendance' && (
                <div>
                    <button onClick={() => { setShowDialog('attendance'); setFormData({ subjectId: '', date: '', status: 'present' }); }} className="btn btn-primary mb-4">+ Mark Attendance</button>
                    <div className="grid gap-4 md:grid-cols-2">
                        {attendance.map(a => (
                            <div key={a.subject._id} className="card">
                                <div className="flex justify-between mb-2">
                                    <span className="font-medium">{a.subject.name}</span>
                                    <span className={`font-bold ${a.percentage >= a.subject.targetAttendance ? 'text-green-500' : 'text-red-500'}`}>{a.percentage}%</span>
                                </div>
                                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div className={`h-full ${a.percentage >= a.subject.targetAttendance ? 'bg-green-500' : 'bg-red-500'}`} style={{ width: `${Math.min(a.percentage, 100)}%` }} />
                                </div>
                                <p className="text-sm text-gray-500 mt-1">{a.present}/{a.total} classes</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'assignments' && (
                <div>
                    <button onClick={() => { setShowDialog('assignment'); setFormData({ title: '', subjectId: '', dueDate: '', priority: 'medium' }); }} className="btn btn-primary mb-4">+ Add Assignment</button>
                    <div className="space-y-2">
                        {assignments.map(a => (
                            <div key={a._id} className="card flex justify-between items-center">
                                <div>
                                    <p className="font-medium">{a.title}</p>
                                    <p className="text-sm text-gray-500">{a.subject?.name} • Due: {format(new Date(a.dueDate), 'MMM dd')}</p>
                                </div>
                                <span className={`text-xs px-2 py-1 rounded ${a.status === 'submitted' ? 'bg-green-100' : 'bg-yellow-100'}`}>{a.status}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Dialogs */}
            {showDialog && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <form onSubmit={showDialog === 'subject' ? submitSubject : showDialog === 'attendance' ? submitAttendance : submitAssignment} className="card w-full max-w-md">
                        <h2 className="text-lg font-bold mb-4">Add {showDialog}</h2>
                        {showDialog === 'subject' && (
                            <div className="space-y-3">
                                <input className="input" placeholder="Subject Name" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                                <input className="input" placeholder="Code" value={formData.code || ''} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                                <input className="input" placeholder="Faculty" value={formData.faculty || ''} onChange={(e) => setFormData({ ...formData, faculty: e.target.value })} />
                                <input type="number" className="input" placeholder="Target %" value={formData.targetAttendance || 75} onChange={(e) => setFormData({ ...formData, targetAttendance: parseInt(e.target.value) })} />
                            </div>
                        )}
                        {showDialog === 'attendance' && (
                            <div className="space-y-3">
                                <select className="input" value={formData.subjectId || ''} onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })} required>
                                    <option value="">Select Subject</option>
                                    {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                </select>
                                <input type="date" className="input" value={formData.date || ''} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
                                <select className="input" value={formData.status || 'present'} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                                    <option value="present">Present</option>
                                    <option value="absent">Absent</option>
                                    <option value="leave">Leave/Cancelled</option>
                                </select>
                            </div>
                        )}
                        {showDialog === 'assignment' && (
                            <div className="space-y-3">
                                <input className="input" placeholder="Title" value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                                <select className="input" value={formData.subjectId || ''} onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })} required>
                                    <option value="">Select Subject</option>
                                    {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                </select>
                                <input type="date" className="input" value={formData.dueDate || ''} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} required />
                                <select className="input" value={formData.priority || 'medium'} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                            </div>
                        )}
                        <div className="flex gap-2 justify-end mt-4">
                            <button type="button" onClick={() => setShowDialog(null)} className="btn btn-secondary">Cancel</button>
                            <button type="submit" className="btn btn-primary">Save</button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
