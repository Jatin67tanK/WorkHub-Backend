const express = require('express');
const router = express.Router();
const Holiday = require('../models/Holiday');
const { protect, authorize } = require('../middleware/auth');
const { getHolidaysByYear, getHolidaysByRange, getAllHolidays } = require('../controllers/holidayController');
// 🟢 Everyone: View the holiday list for the current year
router.get('/', protect, getAllHolidays );

// 🔴 Admin: Add a new holiday
router.post('/', protect, authorize('Admin'), async (req, res) => {
    try {
        const holiday = await Holiday.create(req.body);
        res.status(201).json({ success: true, data: holiday });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// 1. Route for Yearly List
router.get('/year/:year', protect, getHolidaysByYear);

// 2. Route for Range Filter
router.get('/range', protect, getHolidaysByRange);
module.exports = router;