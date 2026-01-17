import { useState, useEffect } from 'react';
import {
    Container,
    Box,
    Typography,
    Tabs,
    Tab,
    Button
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import SubjectsManager from './SubjectsManager';
import AttendanceTracker from './AttendanceTracker';
import AssignmentsList from './AssignmentsList';

export default function CollegeTracker() {
    const [tabValue, setTabValue] = useState(0);

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" fontWeight="bold" mb={3}>
                College Tracker
            </Typography>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
                    <Tab label="Subjects" />
                    <Tab label="Attendance" />
                    <Tab label="Assignments" />
                </Tabs>
            </Box>

            {tabValue === 0 && <SubjectsManager />}
            {tabValue === 1 && <AttendanceTracker />}
            {tabValue === 2 && <AssignmentsList />}
        </Container>
    );
}
