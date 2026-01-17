import mongoose from 'mongoose';

const focusSessionSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    activity: {
        type: String,
        required: [true, 'Activity name is required'],
        trim: true
    },
    category: {
        type: String,
        enum: ['study', 'work', 'hackathon', 'other'],
        default: 'study'
    },
    startTime: {
        type: Date,
        required: [true, 'Start time is required']
    },
    endTime: {
        type: Date
    },
    duration: {
        type: Number, // in minutes
        default: 0
    },
    focusQuality: {
        type: Number,
        min: 1,
        max: 5,
        default: null
    },
    distractionsCount: {
        type: Number,
        default: 0,
        min: 0
    },
    notes: {
        type: String,
        default: ''
    },
    linkedTodoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Todo',
        default: null
    }
}, {
    timestamps: true
});

// Calculate duration before saving
focusSessionSchema.pre('save', function (next) {
    if (this.startTime && this.endTime) {
        const durationMs = this.endTime - this.startTime;
        this.duration = Math.round(durationMs / (1000 * 60)); // Convert to minutes
    }
    next();
});

// Create indexes
focusSessionSchema.index({ userId: 1, startTime: -1 });
focusSessionSchema.index({ linkedTodoId: 1 });

const FocusSession = mongoose.model('FocusSession', focusSessionSchema);

export default FocusSession;
