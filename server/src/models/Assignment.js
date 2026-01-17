import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    subjectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: true
    },
    title: {
        type: String,
        required: [true, 'Assignment title is required'],
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    assignedDate: {
        type: Date,
        default: Date.now
    },
    dueDate: {
        type: Date,
        required: [true, 'Due date is required']
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    status: {
        type: String,
        enum: ['not_started', 'in_progress', 'submitted'],
        default: 'not_started'
    },
    marksObtained: {
        type: Number,
        default: null
    },
    attachmentUrl: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

// Create indexes
assignmentSchema.index({ userId: 1, dueDate: -1 });
assignmentSchema.index({ subjectId: 1 });

const Assignment = mongoose.model('Assignment', assignmentSchema);

export default Assignment;
