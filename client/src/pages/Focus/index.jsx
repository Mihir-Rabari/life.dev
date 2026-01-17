import { useState, useEffect } from 'react';
import {
    Container,
    Box,
    Typography,
    Button,
    Grid,
    Card,
    CardContent,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    IconButton,
    Chip,
    Rating
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon, PlayArrow, Stop } from '@mui/icons-material';
import { LocalizationProvider, DateTimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';
import { focusService } from '../../services/otherServices';
import { format } from 'date-fns';

const categories = ['study', 'work', 'project', 'reading', 'other'];

export default function FocusTracker() {
    const [sessions, setSessions] = useState([]);
    const [stats, setStats] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        activity: '',
        category: 'study',
        startTime: new Date(),
        endTime: new Date(),
        focusQuality: 3,
        distractions: 0,
        notes: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [sessionsRes, statsRes] = await Promise.all([
                focusService.getAll(),
                focusService.getStats()
            ]);
            setSessions(sessionsRes.data.data);
            setStats(statsRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch focus sessions');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await focusService.create(formData);
            toast.success('Focus session added');
            fetchData();
            setDialogOpen(false);
            setFormData({
                activity: '',
                category: 'study',
                startTime: new Date(),
                endTime: new Date(),
                focusQuality: 3,
                distractions: 0,
                notes: ''
            });
        } catch (error) {
            toast.error('Failed to add focus session');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this session?')) {
            try {
                await focusService.delete(id);
                toast.success('Session deleted');
                fetchData();
            } catch (error) {
                toast.error('Failed to delete session');
            }
        }
    };

    const formatMinutes = (minutes) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                    <Typography variant="h4" fontWeight="bold">Focus Tracker</Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        Log Session
                    </Button>
                </Box>

                {/* Stats */}
                {stats && (
                    <Grid container spacing={2} mb={3}>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">Today</Typography>
                                    <Typography variant="h5">{formatMinutes(stats.today.totalMinutes)}</Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {stats.today.sessionCount} sessions
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">This Week</Typography>
                                    <Typography variant="h5">{formatMinutes(stats.thisWeek.totalMinutes)}</Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {stats.thisWeek.sessionCount} sessions
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">Avg Quality</Typography>
                                    <Box display="flex" alignItems="center" gap={1}>
                                        <Typography variant="h5">{stats.today.avgQuality}</Typography>
                                        <Rating value={stats.today.avgQuality} readOnly size="small" />
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">Total Sessions</Typography>
                                    <Typography variant="h5">{sessions.length}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                )}

                {/* Sessions List */}
                <Grid container spacing={2}>
                    {sessions.map((session) => (
                        <Grid item xs={12} sm={6} md={4} key={session._id}>
                            <Card>
                                <CardContent>
                                    <Box display="flex" justifyContent="space-between" alignItems="start">
                                        <Box>
                                            <Typography variant="h6">{session.activity}</Typography>
                                            <Chip label={session.category} size="small" sx={{ mt: 1, textTransform: 'capitalize' }} />
                                        </Box>
                                        <IconButton size="small" onClick={() => handleDelete(session._id)} color="error">
                                            <DeleteIcon />
                                        </IconButton>
                                    </Box>
                                    <Typography variant="h5" color="primary" mt={2}>
                                        {formatMinutes(session.duration || 0)}
                                    </Typography>
                                    {session.focusQuality && (
                                        <Box mt={1}>
                                            <Rating value={session.focusQuality} readOnly size="small" />
                                        </Box>
                                    )}
                                    <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                                        {format(new Date(session.startTime), 'MMM dd, yyyy HH:mm')}
                                    </Typography>
                                    {session.distractions > 0 && (
                                        <Chip label={`${session.distractions} distractions`} size="small" color="warning" sx={{ mt: 1 }} />
                                    )}
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                {/* Add Dialog */}
                <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                    <form onSubmit={handleSubmit}>
                        <DialogTitle>Log Focus Session</DialogTitle>
                        <DialogContent>
                            <TextField
                                fullWidth
                                label="Activity*"
                                value={formData.activity}
                                onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
                                margin="normal"
                                required
                            />
                            <TextField
                                fullWidth
                                select
                                label="Category*"
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                margin="normal"
                            >
                                {categories.map((cat) => (
                                    <MenuItem key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</MenuItem>
                                ))}
                            </TextField>
                            <DateTimePicker
                                label="Start Time*"
                                value={formData.startTime}
                                onChange={(value) => setFormData({ ...formData, startTime: value })}
                                slotProps={{ textField: { fullWidth: true, margin: 'normal' } }}
                            />
                            <DateTimePicker
                                label="End Time*"
                                value={formData.endTime}
                                onChange={(value) => setFormData({ ...formData, endTime: value })}
                                slotProps={{ textField: { fullWidth: true, margin: 'normal' } }}
                            />
                            <Box mt={2}>
                                <Typography gutterBottom>Focus Quality</Typography>
                                <Rating
                                    value={formData.focusQuality}
                                    onChange={(e, value) => setFormData({ ...formData, focusQuality: value })}
                                />
                            </Box>
                            <TextField
                                fullWidth
                                type="number"
                                label="Distractions"
                                value={formData.distractions}
                                onChange={(e) => setFormData({ ...formData, distractions: parseInt(e.target.value) })}
                                margin="normal"
                                inputProps={{ min: 0 }}
                            />
                            <TextField
                                fullWidth
                                label="Notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                margin="normal"
                                multiline
                                rows={2}
                            />
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                            <Button type="submit" variant="contained">Log Session</Button>
                        </DialogActions>
                    </form>
                </Dialog>
            </Container>
        </LocalizationProvider>
    );
}
