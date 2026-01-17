import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hackathonService } from '../services/dataServices';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const statusColors = {
    interested: 'bg-gray-100 text-gray-800',
    registered: 'bg-blue-100 text-blue-800',
    submitted: 'bg-purple-100 text-purple-800',
    shortlisted: 'bg-yellow-100 text-yellow-800',
    finalist: 'bg-orange-100 text-orange-800',
    winner: 'bg-green-100 text-green-800',
    participant: 'bg-cyan-100 text-cyan-800',
    rejected: 'bg-red-100 text-red-800',
    withdrawn: 'bg-gray-100 text-gray-500'
};

export default function Hackathons() {
    const [hackathons, setHackathons] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchHackathons();
    }, []);

    const fetchHackathons = async () => {
        try {
            const res = await hackathonService.getAll();
            setHackathons(res.data.data);
        } catch (error) {
            toast.error('Failed to fetch hackathons');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this hackathon?')) return;
        try {
            await hackathonService.delete(id);
            toast.success('Hackathon deleted');
            fetchHackathons();
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    if (loading) return <div className="text-center py-8">Loading...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Hackathons</h1>
                <Link to="/hackathons/new" className="btn btn-primary">+ Add Hackathon</Link>
            </div>

            {hackathons.length === 0 ? (
                <div className="card text-center py-12">
                    <p className="text-gray-500 mb-4">No hackathons yet</p>
                    <Link to="/hackathons/new" className="btn btn-primary">Add your first hackathon</Link>
                </div>
            ) : (
                <div className="grid gap-4">
                    {hackathons.map((h) => (
                        <div key={h._id} className="card flex justify-between items-start">
                            <div>
                                <h3 className="font-semibold text-lg">{h.name}</h3>
                                <p className="text-gray-500 text-sm">{h.organizer}</p>
                                <div className="flex gap-2 mt-2">
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[h.status]}`}>
                                        {h.status}
                                    </span>
                                    <span className="text-sm text-gray-400">
                                        {format(new Date(h.startDate), 'MMM dd')} - {format(new Date(h.endDate), 'MMM dd, yyyy')}
                                    </span>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Link to={`/hackathons/${h._id}`} className="btn btn-secondary text-sm">Edit</Link>
                                <button onClick={() => handleDelete(h._id)} className="btn btn-danger text-sm">Delete</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
