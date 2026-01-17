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
    IconButton,
    Chip
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { collegeService } from '../../services/collegeService';

export default function SubjectsManager() {
    const [subjects, setSubjects] = useState([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingSubject, setEditingSubject] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        faculty: '',
        targetAttendance: 75
    });

    useEffect(() => {
        fetchSubjects();
    }, []);

    const fetchSubjects = async () => {
        try {
            const response = await collegeService.getSubjects();
            setSubjects(response.data.data);
        } catch (error) {
            toast.error('Failed to fetch subjects');
        }
    };

    const handleOpen = (subject = null) => {
        if (subject) {
            setEditingSubject(subject);
            setFormData(subject);
        } else {
            setEditingSubject(null);
            setFormData({ name: '', code: '', faculty: '', targetAttendance: 75 });
        }
        setDialogOpen(true);
    };

    const handleClose = () => {
        setDialogOpen(false);
        setEditingSubject(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingSubject) {
                await collegeService.updateSubject(editingSubject._id, formData);
                toast.success('Subject updated');
            } else {
                await collegeService.createSubject(formData);
                toast.success('Subject created');
            }
            fetchSubjects();
            handleClose();
        } catch (error) {
            toast.error('Failed to save subject');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this subject?')) {
            try {
                await collegeService.deleteSubject(id);
                toast.success('Subject deleted');
                fetchSubjects();
            } catch (error) {
                toast.error('Failed to delete subject');
            }
        }
    };

    return (
        <Box>
            <Box display="flex" justifyContent="space-between" mb={3}>
                <Typography variant="h6">Subjects</Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>
                    Add Subject
                </Button>
            </Box>

            <Grid container spacing={2}>
                {subjects.map((subject) => (
                    <Grid item xs={12} sm={6} md={4} key={subject._id}>
                        <Card>
                            <CardContent>
                                <Box display="flex" justifyContent="space-between" alignItems="start">
                                    <Box>
                                        <Typography variant="h6">{subject.name}</Typography>
                                        {subject.code && (
                                            <Typography variant="body2" color="text.secondary">
                                                {subject.code}
                                            </Typography>
                                        )}
                                        {subject.faculty && (
                                            <Typography variant="body2" color="text.secondary" mt={1}>
                                                {subject.faculty}
                                            </Typography>
                                        )}
                                        <Chip
                                            label={`Target: ${subject.targetAttendance}%`}
                                            size="small"
                                            sx={{ mt: 1 }}
                                        />
                                    </Box>
                                    <Box>
                                        <IconButton size="small" onClick={() => handleOpen(subject)}>
                                            <EditIcon fontSize="small" />
                                        </IconButton>
                                        <IconButton size="small" onClick={() => handleDelete(subject._id)} color="error">
                                            <DeleteIcon fontSize="small" />
                                        </IconButton>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            <Dialog open={dialogOpen} onClose={handleClose} maxWidth="sm" fullWidth>
                <form onSubmit={handleSubmit}>
                    <DialogTitle>{editingSubject ? 'Edit' : 'Add'} Subject</DialogTitle>
                    <DialogContent>
                        <TextField
                            fullWidth
                            label="Subject Name*"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            margin="normal"
                            required
                        />
                        <TextField
                            fullWidth
                            label="Subject Code"
                            value={formData.code}
                            onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                            margin="normal"
                        />
                        <TextField
                            fullWidth
                            label="Faculty Name"
                            value={formData.faculty}
                            onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                            margin="normal"
                        />
                        <TextField
                            fullWidth
                            type="number"
                            label="Target Attendance %"
                            value={formData.targetAttendance}
                            onChange={(e) => setFormData({ ...formData, targetAttendance: parseInt(e.target.value) })}
                            margin="normal"
                            inputProps={{ min: 0, max: 100 }}
                        />
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleClose}>Cancel</Button>
                        <Button type="submit" variant="contained">
                            {editingSubject ? 'Update' : 'Create'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </Box>
    );
}
