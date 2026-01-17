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
import { Add as AddIcon, Delete as DeleteIcon, TrendingUp } from '@mui/icons-material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { toast } from 'react-toastify';
import { expenseService } from '../../services/otherServices';
import { format } from 'date-fns';

const categories = ['food', 'transport', 'shopping', 'education', 'entertainment', 'bills', 'other'];
const paymentMethods = ['cash', 'card', 'upi', 'net_banking'];

export default function ExpenseTracker() {
    const [expenses, setExpenses] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        amount: '',
        category: 'food',
        date: new Date(),
        paymentMethod: 'upi',
        description: '',
        tags: []
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [expensesRes, analyticsRes] = await Promise.all([
                expenseService.getAll(),
                expenseService.getAnalytics()
            ]);
            setExpenses(expensesRes.data.data);
            setAnalytics(analyticsRes.data.data);
        } catch (error) {
            toast.error('Failed to fetch expenses');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await expenseService.create(formData);
            toast.success('Expense added');
            fetchData();
            setDialogOpen(false);
            setFormData({
                amount: '',
                category: 'food',
                date: new Date(),
                paymentMethod: 'upi',
                description: '',
                tags: []
            });
        } catch (error) {
            toast.error('Failed to add expense');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this expense?')) {
            try {
                await expenseService.delete(id);
                toast.success('Expense deleted');
                fetchData();
            } catch (error) {
                toast.error('Failed to delete expense');
            }
        }
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                    <Typography variant="h4" fontWeight="bold">Expense Tracker</Typography>
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
                        Add Expense
                    </Button>
                </Box>

                {/* Analytics */}
                {analytics && (
                    <Grid container spacing={2} mb={3}>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">Today</Typography>
                                    <Typography variant="h5">₹{analytics.today}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">This Week</Typography>
                                    <Typography variant="h5">₹{analytics.thisWeek}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">This Month</Typography>
                                    <Typography variant="h5">₹{analytics.thisMonth}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                        <Grid item xs={6} sm={3}>
                            <Card>
                                <CardContent>
                                    <Typography color="text.secondary" variant="body2">Categories</Typography>
                                    <Typography variant="h5">{analytics.categoryBreakdown?.length || 0}</Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>
                )}

                {/* Expenses List */}
                <Grid container spacing={2}>
                    {expenses.map((expense) => (
                        <Grid item xs={12} sm={6} md={4} key={expense._id}>
                            <Card>
                                <CardContent>
                                    <Box display="flex" justifyContent="space-between" alignItems="start">
                                        <Box>
                                            <Typography variant="h5" color="error.main">₹{expense.amount}</Typography>
                                            <Chip label={expense.category} size="small" sx={{ mt: 1, textTransform: 'capitalize' }} />
                                        </Box>
                                        <IconButton size="small" onClick={() => handleDelete(expense._id)} color="error">
                                            <DeleteIcon />
                                        </IconButton>
                                    </Box>
                                    <Typography variant="body2" color="text.secondary" mt={1}>
                                        {expense.description || 'No description'}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                                        {format(new Date(expense.date), 'MMM dd, yyyy')} • {expense.paymentMethod}
                                    </Typography>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>

                {/* Add Dialog */}
                <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                    <form onSubmit={handleSubmit}>
                        <DialogTitle>Add Expense</DialogTitle>
                        <DialogContent>
                            <TextField
                                fullWidth
                                type="number"
                                label="Amount*"
                                value={formData.amount}
                                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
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
                            <TextField
                                fullWidth
                                select
                                label="Payment Method*"
                                value={formData.paymentMethod}
                                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                                margin="normal"
                            >
                                {paymentMethods.map((method) => (
                                    <MenuItem key={method} value={method}>{method.toUpperCase()}</MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                fullWidth
                                label="Description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                margin="normal"
                                multiline
                                rows={2}
                            />
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                            <Button type="submit" variant="contained">Add Expense</Button>
                        </DialogActions>
                    </form>
                </Dialog>
            </Container>
        </LocalizationProvider>
    );
}
