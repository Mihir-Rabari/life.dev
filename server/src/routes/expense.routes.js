import express from 'express';
import { body, validationResult } from 'express-validator';
import Expense from '../models/Expense.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// All routes are protected
router.use(protect);

/**
 * @route   GET /api/expenses
 * @desc    Get all expenses
 * @access  Private
 */
router.get('/', async (req, res) => {
    try {
        const { category, paymentMethod, startDate, endDate } = req.query;
        const query = { userId: req.user.id };

        if (category) query.category = category;
        if (paymentMethod) query.paymentMethod = paymentMethod;

        if (startDate || endDate) {
            query.date = {};
            if (startDate) query.date.$gte = new Date(startDate);
            if (endDate) query.date.$lte = new Date(endDate);
        }

        const expenses = await Expense.find(query).sort({ date: -1 });

        res.json({
            success: true,
            count: expenses.length,
            data: expenses
        });
    } catch (error) {
        console.error('Get expenses error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching expenses'
        });
    }
});

/**
 * @route   GET /api/expenses/analytics
 * @desc    Get expense analytics
 * @access  Private
 */
router.get('/analytics', async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));

        // Total spent today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayExpenses = await Expense.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: today }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' }
                }
            }
        ]);

        // Total spent this week
        const weekExpenses = await Expense.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfWeek }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' }
                }
            }
        ]);

        // Total spent this month
        const monthExpenses = await Expense.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfMonth }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' }
                }
            }
        ]);

        // Category-wise breakdown
        const categoryBreakdown = await Expense.aggregate([
            {
                $match: {
                    userId: req.user._id,
                    date: { $gte: startOfMonth }
                }
            },
            {
                $group: {
                    _id: '$category',
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                today: todayExpenses[0]?.total || 0,
                thisWeek: weekExpenses[0]?.total || 0,
                thisMonth: monthExpenses[0]?.total || 0,
                categoryBreakdown
            }
        });
    } catch (error) {
        console.error('Get expense analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching expense analytics'
        });
    }
});

/**
 * @route   POST /api/expenses
 * @desc    Create expense
 * @access  Private
 */
router.post('/', [
    body('amount').isNumeric().withMessage('Amount must be a number'),
    body('category').isIn(['food', 'transport', 'shopping', 'education', 'entertainment', 'bills', 'other']).withMessage('Invalid category')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const expense = await Expense.create({
            ...req.body,
            userId: req.user.id
        });

        res.status(201).json({
            success: true,
            data: expense
        });
    } catch (error) {
        console.error('Create expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating expense'
        });
    }
});

/**
 * @route   PUT /api/expenses/:id
 * @desc    Update expense
 * @access  Private
 */
router.put('/:id', async (req, res) => {
    try {
        let expense = await Expense.findById(req.params.id);

        if (!expense || expense.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        expense = await Expense.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            data: expense
        });
    } catch (error) {
        console.error('Update expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating expense'
        });
    }
});

/**
 * @route   DELETE /api/expenses/:id
 * @desc    Delete expense
 * @access  Private
 */
router.delete('/:id', async (req, res) => {
    try {
        const expense = await Expense.findById(req.params.id);

        if (!expense || expense.userId.toString() !== req.user.id) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        await expense.deleteOne();

        res.json({
            success: true,
            message: 'Expense deleted successfully'
        });
    } catch (error) {
        console.error('Delete expense error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting expense'
        });
    }
});

export default router;
