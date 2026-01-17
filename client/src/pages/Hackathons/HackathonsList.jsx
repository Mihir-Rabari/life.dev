import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Container,
    Box,
    Typography,
    Button,
    Grid,
    Card,
    CardContent,
    CardActions,
    Chip,
    IconButton,
    Menu,
    MenuItem,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Select,
    FormControl,
    InputLabel,
    CircularProgress
} from '@mui/material';
import {
    Add as AddIcon,
    MoreVert as MoreVertIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Event as EventIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { hackathonService } from '../../services/hackathonService';
import { format } from 'date-fns';

const statusColors = {
    interested: 'default',
    registered: 'info',
    submitted: 'primary',
    shortlisted: 'warning',
    finalist: 'secondary',
    winner: 'success',
    participant: 'info',
    rejected: 'error',
    withdrawn: 'default'
};

export default function HackathonsList() {
    const [hackathons, setHackathons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [anchorEl, setAnchorEl] = useState(null);
    const [selectedHackathon, setSelectedHackathon] = useState(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchHackathons();
    }, []);

    const fetchHackathons = async () => {
        try {
            const response = await hackathonService.getAll();
            setHackathons(response.data.data);
        } catch (error) {
            toast.error('Failed to fetch hackathons');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleMenuOpen = (event, hackathon) => {
        setAnchorEl(event.currentTarget);
        setSelectedHackathon(hackathon);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleEdit = () => {
        navigate(`/hackathons/${selectedHackathon._id}/edit`);
        handleMenuClose();
    };

    const handleDeleteClick = () => {
        setDeleteDialogOpen(true);
        handleMenuClose();
    };

    const handleDelete = async () => {
        try {
            await hackathonService.delete(selectedHackathon._id);
            toast.success('Hackathon deleted successfully');
            setHackathons(hackathons.filter(h => h._id !== selectedHackathon._id));
            setDeleteDialogOpen(false);
        } catch (error) {
            toast.error('Failed to delete hackathon');
            console.error(error);
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" fontWeight="bold">
                    Hackathons
                </Typography>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/hackathons/new')}
                >
                    Add Hackathon
                </Button>
            </Box>

            {hackathons.length === 0 ? (
                <Card sx={{ textAlign: 'center', py: 8 }}>
                    <CardContent>
                        <EventIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                        <Typography variant="h6" gutterBottom>
                            No hackathons yet
                        </Typography>
                        <Typography variant="body2" color="text.secondary" mb={3}>
                            Start tracking your hackathon participations
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => navigate('/hackathons/new')}
                        >
                            Add Your First Hackathon
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <Grid container spacing={3}>
                    {hackathons.map((hackathon) => (
                        <Grid item xs={12} md={6} key={hackathon._id}>
                            <Card>
                                <CardContent>
                                    <Box display="flex" justifyContent="space-between" alignItems="start">
                                        <Box flex={1}>
                                            <Typography variant="h6" gutterBottom>
                                                {hackathon.name}
                                            </Typography>
                                            {hackathon.organizer && (
                                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                                    by {hackathon.organizer}
                                                </Typography>
                                            )}
                                        </Box>
                                        <IconButton
                                            size="small"
                                            onClick={(e) => handleMenuOpen(e, hackathon)}
                                        >
                                            <MoreVertIcon />
                                        </IconButton>
                                    </Box>

                                    <Box mt={2} mb={2}>
                                        <Chip
                                            label={hackathon.status}
                                            color={statusColors[hackathon.status]}
                                            size="small"
                                            sx={{ textTransform: 'capitalize' }}
                                        />
                                    </Box>

                                    <Box>
                                        <Typography variant="body2" color="text.secondary">
                                            {format(new Date(hackathon.startDate), 'MMM dd, yyyy')} - {format(new Date(hackathon.endDate), 'MMM dd, yyyy')}
                                        </Typography>
                                        {hackathon.keyDates && hackathon.keyDates.length > 0 && (
                                            <Typography variant="body2" color="text.secondary" mt={1}>
                                                {hackathon.keyDates.length} key date{hackathon.keyDates.length > 1 ? 's' : ''}
                                            </Typography>
                                        )}
                                    </Box>
                                </CardContent>
                                <CardActions>
                                    <Button
                                        size="small"
                                        onClick={() => navigate(`/hackathons/${hackathon._id}`)}
                                    >
                                        View Details
                                    </Button>
                                </CardActions>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}

            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
            >
                <MenuItem onClick={handleEdit}>
                    <EditIcon fontSize="small" sx={{ mr: 1 }} />
                    Edit
                </MenuItem>
                <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
                    <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
                    Delete
                </MenuItem>
            </Menu>

            <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
                <DialogTitle>Delete Hackathon?</DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete "{selectedHackathon?.name}"? This will also remove associated leaves and todos.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleDelete} color="error" variant="contained">
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
}
