const express = require('express');
const router = express.Router();
const Leave = require('../models/Leave');
const { getMyLeaveHistory, getLeaveStats } = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');

// 1. Employee: Apply for leave
router.post('/apply', protect, async (req, res) => {
    try {
        const newLeave = new Leave({
            ...req.body,
            employee_id: req.user.employeeId // Automatically taken from JWT
        });
        await newLeave.save();
        res.status(201).json({ success: true, message: "Leave applied successfully!" });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
router.get('/my-history', protect, getMyLeaveHistory);
// 2. Admin: Update status (Approve/Reject)
router.put('/status/:id', protect, authorize('Admin'), async (req, res) => {
    try {
        const updatedLeave = await Leave.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true }
        );
        res.json({ success: true, data: updatedLeave });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/stats', protect, authorize('Employee'), getLeaveStats);

module.exports = router;