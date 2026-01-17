import { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Card,
    CardContent,
    Grid,
    Typography,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    MenuItem,
    LinearProgress,
    Chip
} from '@mui/material';
import { Add as AddIcon, CheckCircle, Cancel, EventBusy } from '@mui/icons-material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';
import { collegeService } from '../../services/collegeService';

export default function AttendanceTracker() {
    const [subjects, setSubjects] = useState([]);
    const [stats, setStats] = useState([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        subjectId: '',
        date: new Date(),
        type: 'lecture',
        status: 'present',
        timeSlot: '',
        notes: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [subjectsRes, statsRes] = await Promise.all([
                collegeService.getSubjects(),
                collegeService.getAttendanceStats()
            ]);
            setSubjects(subjectsRes.data.data);
            setStats(statsRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch data');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await collegeService.markAttendance(formData);
            toast.success('Attendance marked');
            fetchData();
            setDialogOpen(false);
            setFormData({
                subjectId: '',
                date: new Date(),
                type: 'lecture',
                status: 'present',
                timeSlot: '',
                notes: ''
            });
        } catch (error) {
            toast.error('Failed to mark attendance');
        }
    };

    const getStatusIcon = (status) => {
        if (status === 'present') return <CheckCircle color="success" />;
        if (status === 'absent') return <Cancel color="error" />;
        return <EventBusy color="warning" />;
    };

    const getProgressColor = (percentage, target) => {
        if (percentage >= target) return 'success';
        if (percentage >= target - 10) return 'warning';
        return 'error';
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Box>
                <Box display="flex" justifyContent="space-between" mb={3}>
                    <Typography variant="h6">Attendance</Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        Mark Attendance
                    </Button>
                </Box>

                <Grid container spacing={3}>
                    {stats.map((stat) => (
                        <Grid item xs={12} md={6} key={stat.subject._id}>
                            <Card>
                                <CardContent>
                                    <Typography variant="h6" gutterBottom>
                                        {stat.subject.name}
                                    </Typography>
                                    {stat.subject.code && (
                                        <Typography variant="body2" color="text.secondary" gutterBottom>
                                            {stat.subject.code}
                                        </Typography>
                                    )}

                                    <Box mt={2}>
                                        <Box display="flex" justifyContent="space-between" mb={1}>
                                            <Typography variant="body2">
                                                {stat.present}/{stat.total} classes
                                            </Typography>
                                            <Typography variant="body2" fontWeight="bold">
                                                {stat.percentage}%
                                            </Typography>
                                        </Box>
                                        <LinearProgress
                                            variant="determinate"
                                            value={Math.min(stat.percentage, 100)}
                                            color={getProgressColor(stat.percentage, stat.subject.targetAttendance)}
                                            sx={{ height: 8, borderRadius: 4 }}
                                        />
                                        <Box display="flex" justifyContent="space-between" mt={1}>
                                            <Typography variant="caption" color="text.secondary">
                                                Target: {stat.subject.targetAttendance}%
                                            </Typography>
                                            {stat.belowTarget && (
                                                <Chip label="Below Target" size="small" color="error" />
                                            )}
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                    <form onSubmit={handleSubmit}>
                        <DialogTitle>Mark Attendance</DialogTitle>
                        <DialogContent>
                            <TextField
                                fullWidth
                                select
                                label="Subject*"
                                value={formData.subjectId}
                                onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                                margin="normal"
                                required
                            >
                                {subjects.map((subject) => (
                                    <MenuItem key={subject._id} value={subject._id}>
                                        {subject.name} {subject.code && `(${subject.code})`}
                                    </MenuItem>
                                ))}
                            </TextField>

                            <DatePicker
                                label="Date*"
                                value={formData.date}
                                onChange={(value) => setFormData({ ...formData, date: value })}
                                slotProps={{ textField: { fullWidth: true, margin: 'normal', required: true } }}
                            />

                            <TextField
                                fullWidth
                                select
                                label="Type"
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                margin="normal"
                            >
                                <MenuItem value="lecture">Lecture</MenuItem>
                                <MenuItem value="lab">Lab</MenuItem>
                            </TextField>

                            <TextField
                                fullWidth
                                select
                                label="Status*"
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                margin="normal"
                                required
                            >
                                <MenuItem value="present">Present</MenuItem>
                                <MenuItem value="absent">Absent</MenuItem>
                                <MenuItem value="leave">Leave</MenuItem>
                            </TextField>

                            <TextField
                                fullWidth
                                label="Time Slot"
                                value={formData.timeSlot}
                                onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}
                                margin="normal"
                                placeholder="e.g., 9:00 AM - 10:00 AM"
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
                            <Button type="submit" variant="contained">Mark Attendance</Button>
                        </DialogActions>
                    </form>
                </Dialog>
            </Box>
        </LocalizationProvider>
    );
}
