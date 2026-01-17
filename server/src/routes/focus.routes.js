import express from 'express';
import { body, validationResult } from 'express-validator';
import FocusSession from '../models/FocusSession.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

/**
 * @route   GET /api/focus
 * @desc    Get all focus sessions
 * @access  Private
 */
router.get('/', async (req, res) => {
    try {
        const { category, startDate, endDate } = req.query;
        const query = { userId: req.user.id };

        if (category) query.category = category;

        if (startDate || endDate) {
            query.startTime = {};
            if (startDate) query.startTime.$gte = new Date(startDate);
            if (endDate) query.startTime.$lte = new Date(endDate);
        }

        const sessions = await FocusSession.find(query)
            .populate('linkedTodoId', 'title')
            .sort({ startTime: -1 });

        res.json({
            success: true,
            count: sessions.length,
            data: sessions
        });
    } catch (error) {
        console.error('Get focus sessions error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching focus sessions'
        });
    }
});

/**
 * @route   GET /api/focus/stats
 * @desc    Get focus session statistics
 * @access  Private
 */
router.get('/stats', async (req, res) => {
    try {
        const now = new Date();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));

        // Today's stats
        const todaySessions = await FocusSession.find({
            userId: req.user.id,
            startTime: { $gte: today }
        });

        const todayTotal = todaySessions.reduce((sum, s) => sum + (s.duration || 0), 0);
        const todayCount = todaySessions.length;
        const todayAvgQuality = todaySessions.length > 0
            ? todaySessions.reduce((sum, s) => sum + (s.focusQuality || 0), 0) / todaySessions.filter(s => s.focusQuality).length
            : 0;

        // This week's stats
        const weekSessions = await FocusSession.find({
            userId: req.user.id,
            startTime: { $gte: startOfWeek }
        });

        const weekTotal = weekSessions.reduce((sum, s) => sum + (s.duration || 0), 0);

        // Category breakdown
        const categoryBreakdown = await FocusSession.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    startTime: { $gte: startOfWeek },
                    endTime: { $exists: true }
                }
            },
            {
                $group: {
                    _id: '$category',
                    totalMinutes: { $sum: '$duration' },
                    count: { $sum: 1 },
                    avgQuality: { $avg: '$focusQuality' }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                today: {
                    totalMinutes: todayTotal,
                    sessionCount: todayCount,
                    avgQuality: Math.round(todayAvgQuality * 10) / 10
                },
                thisWeek: {
                    totalMinutes: weekTotal,
                    sessionCount: weekSessions.length
                },
                categoryBreakdown
            }
        });
    } catch (error) {
        console.error('Get focus stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching focus statistics'
        });
    }
});

/**
 * @route   POST /api/focus
 * @desc    Start or create completed focus session
 * @access  Private
 */
router.post('/', [
    body('activity').trim().notEmpty().withMessage('Activity name is required'),
    body('startTime').isISO8601().withMessage('Valid start time is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const session = await FocusSession.create({
            ...req.body,
            userId: req.user.id
        });

        const populatedSession = await FocusSession.findById(session._id).populate('linkedTodoId', 'title');

        res.status(201).json({
            success: true,
            data: populatedSession
        });
    } catch (error) {
        console.error('Create focus session error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating focus session'
        });
    }
});

/**
 * @route   PUT /api/focus/:id
 * @desc    Update focus session (end session, add quality rating, etc.)
 * @access  Private
 */
router.put('/:id', async (req, res) => {
    try {
        let session = await FocusSession.findById(req.params.id);

        if (!session || session.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Focus session not found'
            });
        }

        session = await FocusSession.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).populate('linkedTodoId', 'title');

        res.json({
            success: true,
            data: session
        });
    } catch (error) {
        console.error('Update focus session error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating focus session'
        });
    }
});

/**
 * @route   DELETE /api/focus/:id
 * @desc    Delete focus session
 * @access  Private
 */
router.delete('/:id', async (req, res) => {
    try {
        const session = await FocusSession.findById(req.params.id);

        if (!session || session.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Focus session not found'
            });
        }

        await session.deleteOne();

        res.json({
            success: true,
            message: 'Focus session deleted successfully'
        });
    } catch (error) {
        console.error('Delete focus session error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting focus session'
        });
    }
});

export default router;
