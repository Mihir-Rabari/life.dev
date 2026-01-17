import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import toast from 'react-hot-toast';

const statusOptions = ['interested', 'registered', 'submitted', 'shortlisted', 'finalist', 'winner', 'participant', 'rejected', 'withdrawn'];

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
        <div className="max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">{isEdit ? 'Edit' : 'Add'} Hackathon</h1>
            <form onSubmit={handleSubmit} className="card space-y-4">
                <div>
                    <label className="label">Name *</label>
                    <input className="input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label">Organizer</label>
                        <input className="input" value={formData.organizer} onChange={(e) => setFormData({ ...formData, organizer: e.target.value })} />
                    </div>
                    <div>
                        <label className="label">Status</label>
                        <select className="input" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                            {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                </div>
                <div>
                    <label className="label">Theme / Problem Statement</label>
                    <textarea className="input" rows={2} value={formData.theme} onChange={(e) => setFormData({ ...formData, theme: e.target.value })} />
                </div>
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
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label">Prize Pool</label>
                        <input className="input" value={formData.prizePool} onChange={(e) => setFormData({ ...formData, prizePool: e.target.value })} />
                    </div>
                    <div>
                        <label className="label">URL</label>
                        <input type="url" className="input" value={formData.url} onChange={(e) => setFormData({ ...formData, url: e.target.value })} />
                    </div>
                </div>
                <div>
                    <label className="label">Notes</label>
                    <textarea className="input" rows={3} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </div>
                <div className="flex gap-2 justify-end">
                    <button type="button" onClick={() => navigate('/hackathons')} className="btn btn-secondary">Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Save'}</button>
                </div>
            </form>
        </div>
    );
}
