import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Container,
    Box,
    Paper,
    Typography,
    TextField,
    Button,
    Grid,
    MenuItem,
    IconButton,
    List,
    ListItem,
    ListItemText,
    Divider
} from '@mui/material';
import { ArrowBack as ArrowBackIcon, Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { LocalizationProvider, DatePicker, TimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';
import { hackathonService } from '../../services/hackathonService';
import { format } from 'date-fns';

const statusOptions = [
    'interested', 'registered', 'submitted', 'shortlisted',
    'finalist', 'winner', 'participant', 'rejected', 'withdrawn'
];

const keyDateTypes = ['submission', 'meeting', 'presentation', 'other'];

export default function HackathonForm() {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [formData, setFormData] = useState({
        name: '',
        organizer: '',
        theme: '',
        teamMembers: [],
        registrationDeadline: null,
        startDate: null,
        endDate: null,
        prizePool: '',
        url: '',
        status: 'interested',
        notes: '',
        keyDates: []
    });

    const [teamMemberInput, setTeamMemberInput] = useState('');
    const [newKeyDate, setNewKeyDate] = useState({
        title: '',
        date: null,
        time: '00:00',
        type: 'other',
        notes: ''
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isEdit) {
            fetchHackathon();
        }
    }, [id]);

    const fetchHackathon = async () => {
        try {
            const response = await hackathonService.getById(id);
            const hackathon = response.data.data;
            setFormData({
                ...hackathon,
                registrationDeadline: hackathon.registrationDeadline ? new Date(hackathon.registrationDeadline) : null,
                startDate: new Date(hackathon.startDate),
                endDate: new Date(hackathon.endDate),
                keyDates: hackathon.keyDates.map(kd => ({
                    ...kd,
                    date: new Date(kd.date)
                }))
            });
        } catch (error) {
            toast.error('Failed to fetch hackathon');
            console.error(error);
        }
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleDateChange = (name, value) => {
        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleAddTeamMember = () => {
        if (teamMemberInput.trim()) {
            setFormData({
                ...formData,
                teamMembers: [...formData.teamMembers, teamMemberInput.trim()]
            });
            setTeamMemberInput('');
        }
    };

    const handleRemoveTeamMember = (index) => {
        setFormData({
            ...formData,
            teamMembers: formData.teamMembers.filter((_, i) => i !== index)
        });
    };

    const handleAddKeyDate = () => {
        if (newKeyDate.title && newKeyDate.date) {
            setFormData({
                ...formData,
                keyDates: [...formData.keyDates, { ...newKeyDate }]
            });
            setNewKeyDate({
                title: '',
                date: null,
                time: '00:00',
                type: 'other',
                notes: ''
            });
        } else {
            toast.warning('Please fill in key date title and date');
        }
    };

    const handleRemoveKeyDate = (index) => {
        setFormData({
            ...formData,
            keyDates: formData.keyDates.filter((_, i) => i !== index)
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name || !formData.startDate || !formData.endDate) {
            toast.error('Please fill in required fields');
            return;
        }

        setLoading(true);

        try {
            if (isEdit) {
                await hackathonService.update(id, formData);
                toast.success('Hackathon updated successfully');
            } else {
                await hackathonService.create(formData);
                toast.success('Hackathon created successfully');
            }
            navigate('/hackathons');
        } catch (error) {
            toast.error(`Failed to ${isEdit ? 'update' : 'create'} hackathon`);
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
                <Box mb={3}>
                    <Button
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate('/hackathons')}
                        sx={{ mb: 2 }}
                    >
                        Back to Hackathons
                    </Button>
                    <Typography variant="h4" fontWeight="bold">
                        {isEdit ? 'Edit Hackathon' : 'Add New Hackathon'}
                    </Typography>
                </Box>

                <Paper sx={{ p: 3 }}>
                    <form onSubmit={handleSubmit}>
                        <Grid container spacing={3}>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Hackathon Name*"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Organizer"
                                    name="organizer"
                                    value={formData.organizer}
                                    onChange={handleChange}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    select
                                    label="Status"
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                >
                                    {statusOptions.map((option) => (
                                        <MenuItem key={option} value={option}>
                                            {option.charAt(0).toUpperCase() + option.slice(1)}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Theme / Problem Statement"
                                    name="theme"
                                    value={formData.theme}
                                    onChange={handleChange}
                                    multiline
                                    rows={2}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <DatePicker
                                    label="Start Date*"
                                    value={formData.startDate}
                                    onChange={(value) => handleDateChange('startDate', value)}
                                    slotProps={{ textField: { fullWidth: true, required: true } }}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <DatePicker
                                    label="End Date*"
                                    value={formData.endDate}
                                    onChange={(value) => handleDateChange('endDate', value)}
                                    slotProps={{ textField: { fullWidth: true, required: true } }}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <DatePicker
                                    label="Registration Deadline"
                                    value={formData.registrationDeadline}
                                    onChange={(value) => handleDateChange('registrationDeadline', value)}
                                    slotProps={{ textField: { fullWidth: true } }}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Prize Pool"
                                    name="prizePool"
                                    value={formData.prizePool}
                                    onChange={handleChange}
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Hackathon URL"
                                    name="url"
                                    value={formData.url}
                                    onChange={handleChange}
                                    type="url"
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Notes"
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    multiline
                                    rows={3}
                                />
                            </Grid>

                            <Grid item xs={12}>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="h6" gutterBottom>
                                    Team Members
                                </Typography>
                                <Box display="flex" gap={1} mb={2}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Team Member Name"
                                        value={teamMemberInput}
                                        onChange={(e) => setTeamMemberInput(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTeamMember())}
                                    />
                                    <Button variant="outlined" onClick={handleAddTeamMember}>
                                        Add
                                    </Button>
                                </Box>
                                {formData.teamMembers.length > 0 && (
                                    <List dense>
                                        {formData.teamMembers.map((member, index) => (
                                            <ListItem
                                                key={index}
                                                secondaryAction={
                                                    <IconButton edge="end" onClick={() => handleRemoveTeamMember(index)}>
                                                        <DeleteIcon />
                                                    </IconButton>
                                                }
                                            >
                                                <ListItemText primary={member} />
                                            </ListItem>
                                        ))}
                                    </List>
                                )}
                            </Grid>

                            <Grid item xs={12}>
                                <Divider sx={{ my: 2 }} />
                                <Typography variant="h6" gutterBottom>
                                    Key Dates & Milestones
                                </Typography>

                                <Box sx={{ bgcolor: 'background.default', p: 2, borderRadius: 1, mb: 2 }}>
                                    <Grid container spacing={2}>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                label="Title"
                                                value={newKeyDate.title}
                                                onChange={(e) => setNewKeyDate({ ...newKeyDate, title: e.target.value })}
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                select
                                                label="Type"
                                                value={newKeyDate.type}
                                                onChange={(e) => setNewKeyDate({ ...newKeyDate, type: e.target.value })}
                                            >
                                                {keyDateTypes.map((type) => (
                                                    <MenuItem key={type} value={type}>
                                                        {type.charAt(0).toUpperCase() + type.slice(1)}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <DatePicker
                                                label="Date"
                                                value={newKeyDate.date}
                                                onChange={(value) => setNewKeyDate({ ...newKeyDate, date: value })}
                                                slotProps={{ textField: { fullWidth: true, size: 'small' } }}
                                            />
                                        </Grid>
                                        <Grid item xs={12} sm={6}>
                                            <TextField
                                                fullWidth
                                                size="small"
                                                type="time"
                                                label="Time"
                                                value={newKeyDate.time}
                                                onChange={(e) => setNewKeyDate({ ...newKeyDate, time: e.target.value })}
                                                InputLabelProps={{ shrink: true }}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <Box display="flex" gap={1}>
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    label="Notes"
                                                    value={newKeyDate.notes}
                                                    onChange={(e) => setNewKeyDate({ ...newKeyDate, notes: e.target.value })}
                                                />
                                                <Button variant="contained" onClick={handleAddKeyDate} startIcon={<AddIcon />}>
                                                    Add
                                                </Button>
                                            </Box>
                                        </Grid>
                                    </Grid>
                                </Box>

                                {formData.keyDates.length > 0 && (
                                    <List>
                                        {formData.keyDates.map((keyDate, index) => (
                                            <ListItem
                                                key={index}
                                                sx={{ bgcolor: 'background.paper', mb: 1, borderRadius: 1 }}
                                                secondaryAction={
                                                    <IconButton edge="end" onClick={() => handleRemoveKeyDate(index)}>
                                                        <DeleteIcon />
                                                    </IconButton>
                                                }
                                            >
                                                <ListItemText
                                                    primary={keyDate.title}
                                                    secondary={`${format(keyDate.date, 'MMM dd, yyyy')} at ${keyDate.time} - ${keyDate.type}`}
                                                />
                                            </ListItem>
                                        ))}
                                    </List>
                                )}
                            </Grid>

                            <Grid item xs={12}>
                                <Box display="flex" gap={2} justifyContent="flex-end">
                                    <Button
                                        variant="outlined"
                                        onClick={() => navigate('/hackathons')}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        variant="contained"
                                        disabled={loading}
                                    >
                                        {loading ? 'Saving...' : (isEdit ? 'Update' : 'Create')} Hackathon
                                    </Button>
                                </Box>
                            </Grid>
                        </Grid>
                    </form>
                </Paper>
            </Container>
        </LocalizationProvider>
    );
}
