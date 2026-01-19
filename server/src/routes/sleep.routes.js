import express from 'express';
import { body, validationResult } from 'express-validator';
import Sleep from '../models/Sleep.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

/**
 * @route   GET /api/sleep
 * @desc    Get all sleep records
 * @access  Private
 */
router.get('/', async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const query = { userId: req.user.id };

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const records = await Sleep.find(query).sort({ date: -1 });

        res.json({
            success: true,
            count: records.length,
            data: records
        });
    } catch (error) {
        console.error('Get sleep records error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching sleep records'
        });
    }
});

/**
 * @route   GET /api/sleep/analytics
 * @desc    Get sleep analytics
 * @access  Private
 */
router.get('/analytics', async (req, res) => {
    try {
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);

        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Last night's sleep
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const lastNight = await Sleep.findOne({
            userId: req.user._id,
            date: { $gte: yesterday, $lt: today }
        });

        // Weekly average
        const weekRecords = await Sleep.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfWeek }
                }
            },
            {
                $group: {
                    _id: null,
                    avgDuration: { $avg: '$duration' },
                    avgQuality: { $avg: '$quality' },
                    count: { $sum: 1 }
                }
            }
        ]);

        // Monthly average
        const monthRecords = await Sleep.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfMonth }
                }
            },
            {
                $group: {
                    _id: null,
                    avgDuration: { $avg: '$duration' },
                    avgQuality: { $avg: '$quality' },
                    count: { $sum: 1 }
                }
            }
        ]);

        // Sleep debt (assuming 8 hours ideal)
        const idealSleep = 480; // 8 hours in minutes
        const weeklyDebt = weekRecords[0]
            ? Math.max(0, (idealSleep * weekRecords[0].count) - (weekRecords[0].avgDuration * weekRecords[0].count))
            : 0;

        // Factor frequency
        const factorFrequency = await Sleep.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfMonth }
                }
            },
            { $unwind: '$factors' },
            {
                $group: {
                    _id: '$factors',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        res.json({
            success: true,
            data: {
                lastNight: lastNight ? {
                    duration: lastNight.duration,
                    quality: lastNight.quality,
                    bedTime: lastNight.bedTime,
                    wakeTime: lastNight.wakeTime
                } : null,
                weekAvg: {
                    duration: Math.round(weekRecords[0]?.avgDuration || 0),
                    quality: Math.round((weekRecords[0]?.avgQuality || 0) * 10) / 10,
                    nights: weekRecords[0]?.count || 0
                },
                monthAvg: {
                    duration: Math.round(monthRecords[0]?.avgDuration || 0),
                    quality: Math.round((monthRecords[0]?.avgQuality || 0) * 10) / 10,
                    nights: monthRecords[0]?.count || 0
                },
                sleepDebt: Math.round(weeklyDebt),
                factorFrequency
            }
        });
    } catch (error) {
        console.error('Get sleep analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching sleep analytics'
        });
    }
});

/**
 * @route   POST /api/sleep
 * @desc    Create sleep record
 * @access  Private
 */
router.post('/', [
    body('bedTime').notEmpty().withMessage('Bed time is required'),
    body('wakeTime').notEmpty().withMessage('Wake time is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const record = await Sleep.create({
            ...req.body,
            userId: req.user.id
        });

        res.status(201).json({
            success: true,
            data: record
        });
    } catch (error) {
        console.error('Create sleep record error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating sleep record'
        });
    }
});

/**
 * @route   PUT /api/sleep/:id
 * @desc    Update sleep record
 * @access  Private
 */
router.put('/:id', async (req, res) => {
    try {
        let record = await Sleep.findById(req.params.id);

        if (!record || record.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Sleep record not found'
            });
        }

        record = await Sleep.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            data: record
        });
    } catch (error) {
        console.error('Update sleep record error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating sleep record'
        });
    }
});

/**
 * @route   DELETE /api/sleep/:id
 * @desc    Delete sleep record
 * @access  Private
 */
router.delete('/:id', async (req, res) => {
    try {
        const record = await Sleep.findById(req.params.id);

        if (!record || record.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Sleep record not found'
            });
        }

        await record.deleteOne();

        res.json({
            success: true,
            message: 'Sleep record deleted successfully'
        });
    } catch (error) {
        console.error('Delete sleep record error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting sleep record'
        });
    }
});

export default router;
