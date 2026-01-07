const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    full_name: { type: String, required: true },
    email: { type: String, unique: true }, // 👈 Add this field
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    designation: String,
    shift_type: { type: String, enum: ['Full-time', 'Part-time'] },
    date_of_birth: { type: Date },
    joining_date: { type: Date },
    salary_per_annum: { type: Number },
    is_active: { type: Boolean, default: true }
});

// 🛡️ Safe Export
module.exports = mongoose.models.Employee || mongoose.model('Employee', EmployeeSchema);