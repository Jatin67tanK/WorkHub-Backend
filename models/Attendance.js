const mongoose = require('mongoose');
const AttendanceSchema = new mongoose.Schema({
    employee_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    attendance_date: { type: Date, required: true },
    clock_in_time: { type: Date, required: true },
    clock_out_time: { type: Date },
    session_duration: { type: Number, default: 0 } // In minutes
});
module.exports = mongoose.model('Attendance', AttendanceSchema);