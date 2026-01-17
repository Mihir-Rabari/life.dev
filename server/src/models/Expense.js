import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: 0
    },
    category: {
        type: String,
        enum: ['food', 'transport', 'shopping', 'education', 'entertainment', 'bills', 'other'],
        required: true
    },
    date: {
        type: Date,
        default: Date.now,
        required: true
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'upi', 'card', 'other'],
        default: 'cash'
    },
    description: {
        type: String,
        default: ''
    },
    tags: [{
        type: String
    }],
    isRecurring: {
        type: Boolean,
        default: false
    },
    recurringFrequency: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'none'],
        default: 'none'
    },
    receiptUrl: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

// Create indexes
expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index({ category: 1 });

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
