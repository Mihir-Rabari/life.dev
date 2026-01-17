import mongoose from 'mongoose';

const hourLogSchema = new mongoose.Schema({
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
        enum: ['study', 'work', 'hackathon', 'personal', 'other'],
        default: 'personal'
    },
    date: {
        type: Date,
        default: Date.now,
        required: true
    },
    startTime: {
        type: Date,
        required: [true, 'Start time is required']
    },
    endTime: {
        type: Date,
        required: [true, 'End time is required']
    },
    duration: {
        type: Number, // in minutes
        required: true
    },
    notes: {
        type: String,
        default: ''
    },
    tags: [{
        type: String
    }]
}, {
    timestamps: true
});

// Calculate duration before saving
hourLogSchema.pre('save', function (next) {
    if (this.startTime && this.endTime) {
        const durationMs = this.endTime - this.startTime;
        this.duration = Math.round(durationMs / (1000 * 60)); // Convert to minutes
    }
    next();
});

// Create indexes
hourLogSchema.index({ userId: 1, date: -1 });
hourLogSchema.index({ category: 1 });

const HourLog = mongoose.model('HourLog', hourLogSchema);

export default HourLog;
