import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Button,
    Card,
    CardContent,
    Grid,
    Typography,
    Chip,
    IconButton,
    Menu,
    MenuItem
} from '@mui/material';
import { Add as AddIcon, MoreVert, Edit, Delete } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { collegeService } from '../../services/collegeService';
import { format } from 'date-fns';

const priorityColors = {
    low: 'default',
    medium: 'warning',
    high: 'error'
};

const statusColors = {
    not_started: 'default',
    in_progress: 'info',
    submitted: 'success'
};

export default function AssignmentsList() {
    const [assignments, setAssignments] = useState([]);
    const [anchorEl, setAnchorEl] = useState(null);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        fetchAssignments();
    }, []);

    const fetchAssignments = async () => {
        try {
            const response = await collegeService.getAssignments();
            setAssignments(response.data.data);
        } catch (error) {
            toast.error('Failed to fetch assignments');
        }
    };

    const handleMenuOpen = (event, assignment) => {
        setAnchorEl(event.currentTarget);
        setSelectedAssignment(assignment);
    };

    const handleMenuClose = () => {
        setAnchorEl(null);
    };

    const handleDelete = async () => {
        try {
            await collegeService.deleteAssignment(selectedAssignment._id);
            toast.success('Assignment deleted');
            fetchAssignments();
            handleMenuClose();
        } catch (error) {
            toast.error('Failed to delete assignment');
        }
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" mb={3}>
                <Typography variant="h6">Assignments</Typography>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/college/assignments/new')}
                >
                    Add Assignment
                </Button>
            </Box>

            {assignments.length === 0 ? (
                <Card sx={{ textAlign: 'center', py: 8 }}>
                    <CardContent>
                        <Typography variant="h6" gutterBottom>No assignments yet</Typography>
                        <Typography variant="body2" color="text.secondary" mb={3}>
                            Start tracking your assignments
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => navigate('/college/assignments/new')}
                        >
                            Add First Assignment
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <Grid container spacing={3}>
                    {assignments.map((assignment) => (
                        <Grid item xs={12} md={6} key={assignment._id}>
                            <Card>
                                <CardContent>
                                    <Box display="flex" justifyContent="space-between" alignItems="start">
                                        <Box flex={1}>
                                            <Typography variant="h6" gutterBottom>
                                                {assignment.title}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                                {assignment.subjectId?.name}
                                            </Typography>
                                        </Box>
                                        <IconButton size="small" onClick={(e) => handleMenuOpen(e, assignment)}>
                                            <MoreVert />
                                        </IconButton>
                                    </Box>

                                    {assignment.description && (
                                        <Typography variant="body2" color="text.secondary" mb={2}>
                                            {assignment.description.substring(0, 100)}
                                            {assignment.description.length > 100 && '...'}
                                        </Typography>
                                    )}

                                    <Box display="flex" gap={1} flexWrap="wrap" mb={2}>
                                        <Chip
                                            label={assignment.priority}
                                            color={priorityColors[assignment.priority]}
                                            size="small"
                                            sx={{ textTransform: 'capitalize' }}
                                        />
                                        <Chip
                                            label={assignment.status.replace('_', ' ')}
                                            color={statusColors[assignment.status]}
                                            size="small"
                                            sx={{ textTransform: 'capitalize' }}
                                        />
                                    </Box>

                                    <Typography variant="body2" color="text.secondary">
                                        Due: {format(new Date(assignment.dueDate), 'MMM dd, yyyy')}
                                    </Typography>
                                    {assignment.marksObtained && (
                                        <Typography variant="body2" color="success.main" mt={1}>
                                            Marks: {assignment.marksObtained}
                                        </Typography>
                                    )}
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}

            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
                <MenuItem onClick={() => {
                    navigate(`/college/assignments/${selectedAssignment._id}/edit`);
                    handleMenuClose();
                }}>
                    <Edit fontSize="small" sx={{ mr: 1 }} />
                    Edit
                </MenuItem>
                <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}>
                    <Delete fontSize="small" sx={{ mr: 1 }} />
                    Delete
                </MenuItem>
            </Menu>
        </Box>
    );
}
