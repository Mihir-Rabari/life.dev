import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Container,
    Grid,
    Card,
    CardContent,
    Typography,
    Box,
    Chip,
    Button,
    List,
    ListItem,
    ListItemText,
    LinearProgress
} from '@mui/material';
import {
    EmojiEvents,
    EventBusy,
    School,
    TaskAlt,
    AttachMoney,
    Timer,
    TrendingUp
} from '@mui/icons-material';
import { hackathonService } from '../../services/hackathonService';
import { leaveService } from '../../services/leaveService';
import { collegeService } from '../../services/collegeService';
import { todoService } from '../../services/todoService';
import { format } from 'date-fns';

export default function Dashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        hackathons: 0,
        leaves: { thisMonth: 0 },
        attendance: [],
        todos: { total: 0, inProgress: 0, overdue: 0 }
    });
    const [recentHackathons, setRecentHackathons] = useState([]);
    const [upcomingTodos, setUpcomingTodos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        try {
            const [
                hackathonsRes,
                leavesRes,
                attendanceRes,
                todosStatRes,
                todosRes
            ] = await Promise.all([
                hackathonService.getAll(),
                leaveService.getStats(),
                collegeService.getAttendanceStats(),
                todoService.getStats(),
                todoService.getAll({ showCompleted: 'false' })
            ]);

            setStats({
                hackathons: hackathonsRes.data.count,
                leaves: leavesRes.data.data,
                attendance: attendanceRes.data.data || [],
                todos: todosStatRes.data.data
            });

            setRecentHackathons(hackathonsRes.data.data.slice(0, 3));
            setUpcomingTodos(todosRes.data.data
                .filter(t => t.dueDate)
                .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
                .slice(0, 5)
            );
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const StatCard = ({ icon, title, value, color, onClick }) => (
        <Card sx={{ cursor: onClick ? 'pointer' : 'default' }} onClick={onClick}>
            <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                    {icon}
                    <Typography variant="body2" color="text.secondary" ml={1}>
                        {title}
                    </Typography>
                </Box>
                <Typography variant="h4" fontWeight="bold" color={color || 'text.primary'}>
                    {value}
                </Typography>
            </CardContent>
        </Card>
    );

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" fontWeight="bold" mb={4}>
                Dashboard
            </Typography>

            {/* Stats Overview */}
            <Grid container spacing={3} mb={4}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        icon={<EmojiEvents color="secondary" />}
                        title="Active Hackathons"
                        value={stats.hackathons}
                        onClick={() => navigate('/hackathons')}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        icon={<TaskAlt color="primary" />}
                        title="Active Todos"
                        value={stats.todos.total}
                        onClick={() => navigate('/todos')}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        icon={<EventBusy color="error" />}
                        title="Overdue Tasks"
                        value={stats.todos.overdue}
                        color="error.main"
                        onClick={() => navigate('/todos')}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        icon={<TrendingUp color="success" />}
                        title="In Progress"
                        value={stats.todos.inProgress}
                        color="success.main"
                        onClick={() => navigate('/todos')}
                    />
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                {/* Recent Hackathons */}
                <Grid item xs={12} md={6}>
                    <Card>
                        <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                <Typography variant="h6">Recent Hackathons</Typography>
                                <Button size="small" onClick={() => navigate('/hackathons')}>
                                    View All
                                </Button>
                            </Box>
                            {recentHackathons.length === 0 ? (
                                <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
                                    No hackathons yet
                                </Typography>
                            ) : (
                                <List>
                                    {recentHackathons.map((hackathon) => (
                                        <ListItem key={hackathon._id} disablePadding sx={{ mb: 1 }}>
                                            <ListItemText
                                                primary={hackathon.name}
                                                secondary={
                                                    <Box display="flex" gap={1} mt={0.5}>
                                                        <Chip label={hackathon.status} size="small" />
                                                        <Typography variant="caption" color="text.secondary">
                                                            {format(new Date(hackathon.startDate), 'MMM dd')}
                                                        </Typography>
                                                    </Box>
                                                }
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Upcoming Todos */}
                <Grid item xs={12} md={6}>
                    <Card>
                        <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                <Typography variant="h6">Upcoming Todos</Typography>
                                <Button size="small" onClick={() => navigate('/todos')}>
                                    View All
                                </Button>
                            </Box>
                            {upcomingTodos.length === 0 ? (
                                <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
                                    No upcoming todos
                                </Typography>
                            ) : (
                                <List>
                                    {upcomingTodos.map((todo) => (
                                        <ListItem key={todo._id} disablePadding sx={{ mb: 1 }}>
                                            <ListItemText
                                                primary={todo.title}
                                                secondary={
                                                    <Box display="flex" gap={1} mt={0.5}>
                                                        <Chip label={todo.category} size="small" />
                                                        <Typography variant="caption" color="text.secondary">
                                                            Due: {format(new Date(todo.dueDate), 'MMM dd, yyyy')}
                                                        </Typography>
                                                    </Box>
                                                }
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Attendance Overview */}
                <Grid item xs={12}>
                    <Card>
                        <CardContent>
                            <Typography variant="h6" mb={2}>Attendance Overview</Typography>
                            {stats.attendance.length === 0 ? (
                                <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
                                    No subjects added yet
                                </Typography>
                            ) : (
                                <Grid container spacing={2}>
                                    {stats.attendance.slice(0, 4).map((stat) => (
                                        <Grid item xs={12} sm={6} md={3} key={stat.subject._id}>
                                            <Box>
                                                <Typography variant="body2" gutterBottom>
                                                    {stat.subject.name}
                                                </Typography>
                                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        {stat.present}/{stat.total}
                                                    </Typography>
                                                    <Typography variant="caption" fontWeight="bold">
                                                        {stat.percentage}%
                                                    </Typography>
                                                </Box>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={Math.min(stat.percentage, 100)}
                                                    color={stat.percentage >= stat.subject.targetAttendance ? 'success' : 'error'}
                                                    sx={{ height: 6, borderRadius: 3 }}
                                                />
                                            </Box>
                                        </Grid>
                                    ))}
                                </Grid>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                {/* Quick Actions */}
                <Grid item xs={12}>
                    <Card>
                        <CardContent>
                            <Typography variant="h6" mb={2}>Quick Actions</Typography>
                            <Grid container spacing={2}>
                                <Grid item xs={6} sm={4} md={2}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<EmojiEvents />}
                                        onClick={() => navigate('/hackathons/new')}
                                    >
                                        Add Hackathon
                                    </Button>
                                </Grid>
                                <Grid item xs={6} sm={4} md={2}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<TaskAlt />}
                                        onClick={() => navigate('/todos')}
                                    >
                                        Add Todo
                                    </Button>
                                </Grid>
                                <Grid item xs={6} sm={4} md={2}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<EventBusy />}
                                        onClick={() => navigate('/leaves/new')}
                                    >
                                        Add Leave
                                    </Button>
                                </Grid>
                                <Grid item xs={6} sm={4} md={2}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<School />}
                                        onClick={() => navigate('/college')}
                                    >
                                        Mark Attendance
                                    </Button>
                                </Grid>
                                <Grid item xs={6} sm={4} md={2}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<AttachMoney />}
                                        onClick={() => navigate('/expenses')}
                                    >
                                        Log Expense
                                    </Button>
                                </Grid>
                                <Grid item xs={6} sm={4} md={2}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<Timer />}
                                        onClick={() => navigate('/focus')}
                                    >
                                        Start Focus
                                    </Button>
                                </Grid>
                            </Grid>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Container>
    );
}
