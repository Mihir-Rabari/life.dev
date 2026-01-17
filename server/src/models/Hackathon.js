import mongoose from 'mongoose';

const keyDateSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Key date title is required'],
        trim: true
    },
    date: {
        type: Date,
        required: [true, 'Date is required']
    },
    time: {
        type: String,
        default: '00:00'
    },
    type: {
        type: String,
        enum: ['submission', 'meeting', 'presentation', 'other'],
        default: 'other'
    },
    reminderTimes: {
        type: [Number], // minutes before event
        default: [1440, 360, 60] // 24hr, 6hr, 1hr
    },
    notes: {
        type: String,
        default: ''
    },
    completed: {
        type: Boolean,
        default: false
    }
});

const hackathonSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    name: {
        type: String,
        required: [true, 'Hackathon name is required'],
        trim: true
    },
    organizer: {
        type: String,
        default: ''
    },
    theme: {
        type: String,
        default: ''
    },
    teamMembers: [{
        type: String
    }],
    registrationDeadline: {
        type: Date
    },
    startDate: {
        type: Date,
        required: [true, 'Start date is required']
    },
    endDate: {
        type: Date,
        required: [true, 'End date is required']
    },
    prizePool: {
        type: String,
        default: ''
    },
    url: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['interested', 'registered', 'submitted', 'shortlisted', 'finalist', 'winner', 'participant', 'rejected', 'withdrawn'],
        default: 'interested'
    },
    notes: {
        type: String,
        default: ''
    },
    keyDates: [keyDateSchema]
}, {
    timestamps: true
});

// Create indexes for efficient querying
hackathonSchema.index({ userId: 1, startDate: -1 });
hackathonSchema.index({ status: 1 });

const Hackathon = mongoose.model('Hackathon', hackathonSchema);

export default Hackathon;
