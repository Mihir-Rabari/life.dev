import mongoose from 'mongoose';

const sleepSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    bedTime: {
        type: String, // HH:MM format
        required: [true, 'Bed time is required']
    },
    wakeTime: {
        type: String, // HH:MM format
        required: [true, 'Wake time is required']
    },
    duration: {
        type: Number, // in minutes
        default: 0
    },
    quality: {
        type: Number, // 1-5 rating
        min: 1,
        max: 5,
        default: 3
    },
    notes: {
        type: String,
        default: ''
    },
    factors: [{
        type: String,
        enum: ['caffeine', 'exercise', 'stress', 'screen', 'late_meal', 'alcohol', 'nap']
    }]
}, {
    timestamps: true
});

// Calculate duration before saving
sleepSchema.pre('save', function (next) {
    if (this.bedTime && this.wakeTime) {
        const [bedH, bedM] = this.bedTime.split(':').map(Number);
        const [wakeH, wakeM] = this.wakeTime.split(':').map(Number);

        let bedMinutes = bedH * 60 + bedM;
        let wakeMinutes = wakeH * 60 + wakeM;

        // If wake time is less than bed time, assume next day
        if (wakeMinutes < bedMinutes) {
            wakeMinutes += 24 * 60;
        }

        this.duration = wakeMinutes - bedMinutes;
    }
    next();
});

// Create indexes
sleepSchema.index({ userId: 1, date: -1 });

const Sleep = mongoose.model('Sleep', sleepSchema);

export default Sleep;
