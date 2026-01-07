const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const { protect, authorize } = require('../middleware/auth');

// ➕ Create a New Department (Admin Only)
router.post('/add', protect, authorize('Admin'), async (req, res) => {
    try {
        const { dept_name, description } = req.body;
        const department = await Department.create({ dept_name, description });
        
        res.status(201).json({ success: true, data: department });
    } catch (err) {
        res.status(400).json({ success: false, message: "Department already exists or invalid data" });
    }
});

// 📋 Get All Departments (Used in Dropdowns for Employee Creation)
router.get('/all', protect, async (req, res) => {
    try {
        const departments = await Department.find().select('dept_name _id'); // Only send name and ID
        res.json({ success: true, data: departments });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
module.exports = router;