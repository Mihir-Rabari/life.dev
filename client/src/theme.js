import { createTheme } from '@mui/material/styles';

const getTheme = (mode) => createTheme({
    palette: {
        mode,
        primary: {
            main: '#2196F3', // Blue - Default/Hackathons
            light: '#64B5F6',
            dark: '#1976D2',
        },
        secondary: {
            main: '#FF9800', // Orange - Assignments
            light: '#FFB74D',
            dark: '#F57C00',
        },
        success: {
            main: '#4CAF50', // Green - Attendance
        },
        error: {
            main: '#F44336', // Red - Expenses
        },
        warning: {
            main: '#FF9800', // Orange
        },
        info: {
            main: '#009688', // Teal - Focus
        },
        // Custom colors for modules
        hackathon: {
            main: '#2196F3',
        },
        assignment: {
            main: '#FF9800',
        },
        attendance: {
            main: '#4CAF50',
        },
        leave: {
            main: '#9C27B0', // Purple
        },
        expense: {
            main: '#F44336',
        },
        focus: {
            main: '#009688',
        },
        personal: {
            main: '#607D8B', // Gray
        },
        background: {
            default: mode === 'dark' ? '#0a0a0a' : '#f5f5f5',
            paper: mode === 'dark' ? '#1a1a1a' : '#ffffff',
        },
    },
    typography: {
        fontFamily: [
            'Inter',
            'Roboto',
            '-apple-system',
            'BlinkMacSystemFont',
            '"Segoe UI"',
            '"Helvetica Neue"',
            'Arial',
            'sans-serif',
        ].join(','),
        h1: {
            fontWeight: 700,
        },
        h2: {
            fontWeight: 700,
        },
        h3: {
            fontWeight: 600,
        },
        h4: {
            fontWeight: 600,
        },
        h5: {
            fontWeight: 500,
        },
        h6: {
            fontWeight: 500,
        },
    },
    shape: {
        borderRadius: 12,
    },
    components: {
        MuiButton: {
            styleOverrides: {
                root: {
                    textTransform: 'none',
                    fontWeight: 500,
                    borderRadius: 8,
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    boxShadow: mode === 'dark'
                        ? '0 4px 6px rgba(0, 0, 0, 0.3)'
                        : '0 4px 6px rgba(0, 0, 0, 0.1)',
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                },
            },
        },
    },
});

export default getTheme;
