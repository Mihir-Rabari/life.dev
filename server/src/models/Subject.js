import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    name: {
        type: String,
        required: [true, 'Subject name is required'],
        trim: true
    },
    code: {
        type: String,
        default: '',
        trim: true
    },
    faculty: {
        type: String,
        default: ''
    },
    targetAttendance: {
        type: Number,
        default: 75,
        min: 0,
        max: 100
    }
}, {
    timestamps: true
});

const Subject = mongoose.model('Subject', subjectSchema);

export default Subject;
