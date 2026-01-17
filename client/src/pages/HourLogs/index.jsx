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
    Chip
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { LocalizationProvider, DatePicker, TimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';
import { hourlogService } from '../../services/otherServices';
import { format } from 'date-fns';

const categories = ['work', 'study', 'project', 'learning', 'other'];

export default function HourLogger() {
    const [logs, setLogs] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        activity: '',
        category: 'study',
        date: new Date(),
        startTime: new Date(),
        endTime: new Date(),
        notes: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [logsRes, analyticsRes] = await Promise.all([
                hourlogService.getAll(),
                hourlogService.getAnalytics()
            ]);
            setLogs(logsRes.data.data);
            setAnalytics(analyticsRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch hour logs');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await hourlogService.create(formData);
            toast.success('Hour log added');
            fetchData();
            setDialogOpen(false);
            setFormData({
                activity: '',
                category: 'study',
                date: new Date(),
                startTime: new Date(),
                endTime: new Date(),
                notes: ''
            });
        } catch (error) {
            toast.error('Failed to add hour log');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this log?')) {
            try {
                await hourlogService.delete(id);
                toast.success('Log deleted');
                fetchData();
            } catch (error) {
                toast.error('Failed to delete log');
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
                    <Typography variant="h4" fontWeight="bold">Hour Logger</Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        Log Hours
                    </Button>
                </Box>

                {/* Analytics */}
                {analytics && (
                    <Grid container spacing={2} mb={3}>
                        <Grid item xs={6} sm={4}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">Today</Typography>
                                    <Typography variant="h5">{formatMinutes(analytics.today)}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={4}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">This Week</Typography>
                                    <Typography variant="h5">{formatMinutes(analytics.thisWeek)}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={4}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">This Month</Typography>
                                    <Typography variant="h5">{formatMinutes(analytics.thisMonth)}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                )}

                {/* Logs List */}
                <Grid container spacing={2}>
                    {logs.map((log) => (
                        <Grid item xs={12} sm={6} md={4} key={log._id}>
                            <Card>
                                <CardContent>
                                    <Box display="flex" justifyContent="space-between" alignItems="start">
                                        <Box>
                                            <Typography variant="h6">{log.activity}</Typography>
                                            <Chip label={log.category} size="small" sx={{ mt: 1, textTransform: 'capitalize' }} />
                                        </Box>
                                        <IconButton size="small" onClick={() => handleDelete(log._id)} color="error">
                                            <DeleteIcon />
                                        </IconButton>
                                    </Box>
                                    <Typography variant="h5" color="primary" mt={2}>
                                        {formatMinutes(log.duration)}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {format(new Date(log.date), 'MMM dd, yyyy')}
                                    </Typography>
                                    {log.notes && (
                                        <Typography variant="body2" color="text.secondary" mt={1}>
                                            {log.notes}
                                        </Typography>
                                    )}
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                {/* Add Dialog */}
                <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                    <form onSubmit={handleSubmit}>
                        <DialogTitle>Log Hours</DialogTitle>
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
                            <DatePicker
                                label="Date*"
                                value={formData.date}
                                onChange={(value) => setFormData({ ...formData, date: value })}
                                slotProps={{ textField: { fullWidth: true, margin: 'normal' } }}
                            />
                            <TimePicker
                                label="Start Time*"
                                value={formData.startTime}
                                onChange={(value) => setFormData({ ...formData, startTime: value })}
                                slotProps={{ textField: { fullWidth: true, margin: 'normal' } }}
                            />
                            <TimePicker
                                label="End Time*"
                                value={formData.endTime}
                                onChange={(value) => setFormData({ ...formData, endTime: value })}
                                slotProps={{ textField: { fullWidth: true, margin: 'normal' } }}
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
                            <Button type="submit" variant="contained">Log Hours</Button>
                        </DialogActions>
                    </form>
                </Dialog>
            </Container>
        </LocalizationProvider>
    );
}
