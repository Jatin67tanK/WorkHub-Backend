const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');

router.post('/initialize', async (req, res) => {
    try {
        // 🚨 STEP 0: Clear existing data to avoid conflicts/validation errors
        await User.deleteMany({});
        await Employee.deleteMany({});
        await Department.deleteMany({});

        // 🏢 STEP 1: Create Departments first
        const itDept = await Department.create({ 
            dept_name: "IT", 
            description: "Technical Support" 
        });
        const hrDept = await Department.create({ 
            dept_name: "HR", 
            description: "Human Resources" 
        });

        // 🔑 STEP 2: Create Admin User
        await User.create({ 
            username: "admin", 
            password: "adminpassword", 
            role: "Admin" 
        });

        // 👤 STEP 3: Create Employee User
        const empUser = await User.create({ 
            username: "john", 
            password: "userpassword", 
            role: "Employee" 
        });

        // 🔗 STEP 4: Link Employee to the Department ID (itDept._id)
        const newEmployee = await Employee.create({
            user_id: empUser._id,
            full_name: "John Doe",
            department: itDept._id, // This is now a valid ObjectId, not a string!
            designation: "Developer",
            shift_type: "Full-time",
            joining_date: new Date(),
            salary_per_annum: 50000,
            is_active: true
        });

        res.json({ 
            success: true, 
            message: "Database Reset and Seeded Successfully!",
            data: {
                employee_id: newEmployee._id,
                department_id: itDept._id
            }
        });

    } catch (err) {
        console.error("Seed Error:", err);
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;