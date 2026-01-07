const mongoose = require('mongoose');

const DepartmentSchema = new mongoose.Schema({
    dept_name: { 
        type: String, 
        required: true, 
        unique: true, 
        trim: true 
    },
    description: { 
        type: String 
    },
    created_at: { 
        type: Date, 
        default: Date.now 
    }
});

module.exports = mongoose.model('Department', DepartmentSchema);