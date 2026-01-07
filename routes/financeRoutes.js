const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const { protect, authorize } = require('../middleware/auth');

// Employee: View my own salary
router.get('/my-salary', protect, async (req, res) => {
    try {
        const emp = await Employee.findById(req.user.employeeId, 'salary_per_annum full_name');
        res.json({ success: true, data: emp });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// Admin: Update any salary
router.put('/update/:id', protect, authorize('Admin'), async (req, res) => {
    try {
        const emp = await Employee.findByIdAndUpdate(req.params.id, { salary_per_annum: req.body.salary }, { new: true });
        res.json({ success: true, message: "Salary updated", data: emp });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;