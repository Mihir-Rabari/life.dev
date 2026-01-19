import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Import Routes
import authRoutes from './routes/auth.routes.js';
import hackathonRoutes from './routes/hackathon.routes.js';
import leaveRoutes from './routes/leave.routes.js';
import collegeRoutes from './routes/college.routes.js';
import todoRoutes from './routes/todo.routes.js';
import expenseRoutes from './routes/expense.routes.js';
import hourlogRoutes from './routes/hourlog.routes.js';
import focusRoutes from './routes/focus.routes.js';
import sleepRoutes from './routes/sleep.routes.js';

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/hackathons', hackathonRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/college', collegeRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/hourlogs', hourlogRoutes);
app.use('/api/focus', focusRoutes);
app.use('/api/sleep', sleepRoutes);
// app.use('/api/hackathons', hackathonRoutes);
// app.use('/api/leaves', leaveRoutes);
// app.use('/api/college', collegeRoutes);
// app.use('/api/todos', todoRoutes);
// app.use('/api/expenses', expenseRoutes);
// app.use('/api/hourlogs', hourlogRoutes);
// app.use('/api/focus', focusRoutes);
// app.use('/api/agenda', agendaRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
});

export default app;
