import { Box, Typography, Container } from '@mui/material';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
    const { user } = useAuth();

    return (
        <Container maxWidth="lg">
            <Box sx={{ mt: 4 }}>
                <Typography variant="h3" gutterBottom>
                    Welcome, {user?.name}! 👋
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Your Personal ERP System Dashboard
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    Dashboard content coming soon...
                </Typography>
            </Box>
        </Container>
    );
}
