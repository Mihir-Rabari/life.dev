import express from 'express';
import { body, validationResult } from 'express-validator';
import HourLog from '../models/HourLog.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

/**
 * @route   GET /api/hourlogs
 * @desc    Get all hour logs
 * @access  Private
 */
router.get('/', async (req, res) => {
    try {
        const { category, startDate, endDate } = req.query;
        const query = { userId: req.user.id };

        if (category) query.category = category;

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const logs = await HourLog.find(query).sort({ date: -1, startTime: -1 });

        res.json({
            success: true,
            count: logs.length,
            data: logs
        });
    } catch (error) {
        console.error('Get hour logs error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching hour logs'
        });
    }
});

/**
 * @route   GET /api/hourlogs/analytics
 * @desc    Get hour log analytics
 * @access  Private
 */
router.get('/analytics', async (req, res) => {
    try {
        const now = new Date();
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Total hours today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayLogs = await HourLog.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: today }
                }
            },
            {
                $group: {
                    _id: null,
                    totalMinutes: { $sum: '$duration' }
                }
            }
        ]);

        // Total hours this week
        const weekLogs = await HourLog.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfWeek }
                }
            },
            {
                $group: {
                    _id: null,
                    totalMinutes: { $sum: '$duration' }
                }
            }
        ]);

        // Total hours this month
        const monthLogs = await HourLog.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfMonth }
                }
            },
            {
                $group: {
                    _id: null,
                    totalMinutes: { $sum: '$duration' }
                }
            }
        ]);

        // Category-wise breakdown
        const categoryBreakdown = await HourLog.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfMonth }
                }
            },
            {
                $group: {
                    _id: '$category',
                    totalMinutes: { $sum: '$duration' },
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                today: todayLogs[0]?.totalMinutes || 0,
                thisWeek: weekLogs[0]?.totalMinutes || 0,
                thisMonth: monthLogs[0]?.totalMinutes || 0,
                categoryBreakdown
            }
        });
    } catch (error) {
        console.error('Get hour log analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching hour log analytics'
        });
    }
});

/**
 * @route   POST /api/hourlogs
 * @desc    Create hour log
 * @access  Private
 */
router.post('/', [
    body('activity').trim().notEmpty().withMessage('Activity name is required'),
    body('startTime').isISO8601().withMessage('Valid start time is required'),
    body('endTime').isISO8601().withMessage('Valid end time is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const log = await HourLog.create({
            ...req.body,
            userId: req.user.id
        });

        res.status(201).json({
            success: true,
            data: log
        });
    } catch (error) {
        console.error('Create hour log error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating hour log'
        });
    }
});

/**
 * @route   PUT /api/hourlogs/:id
 * @desc    Update hour log
 * @access  Private
 */
router.put('/:id', async (req, res) => {
    try {
        let log = await HourLog.findById(req.params.id);

        if (!log || log.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Hour log not found'
            });
        }

        log = await HourLog.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            data: log
        });
    } catch (error) {
        console.error('Update hour log error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating hour log'
        });
    }
});

/**
 * @route   DELETE /api/hourlogs/:id
 * @desc    Delete hour log
 * @access  Private
 */
router.delete('/:id', async (req, res) => {
    try {
        const log = await HourLog.findById(req.params.id);

        if (!log || log.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Hour log not found'
            });
        }

        await log.deleteOne();

        res.json({
            success: true,
            message: 'Hour log deleted successfully'
        });
    } catch (error) {
        console.error('Delete hour log error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting hour log'
        });
    }
});

export default router;
