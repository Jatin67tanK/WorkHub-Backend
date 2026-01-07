const mongoose = require('mongoose');

const LeaveSchema = new mongoose.Schema({
    employee_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    leave_type: { type: String, required: true }, // e.g., Sick, Casual, Vacation
    from_date: { type: Date, required: true },
    to_date: { type: Date, required: true },
    reason: { type: String },
    status: { 
        type: String, 
        enum: ['Pending', 'Approved', 'Rejected'], 
        default: 'Pending' 
    },
    applied_date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Leave', LeaveSchema);