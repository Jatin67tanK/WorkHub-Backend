const express = require('express');
const router = express.Router();
const { clockIn, clockOut ,getAttendanceHistory, getEmployeeDailySessions } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');
router.post('/clock-in', protect, clockIn);
router.post('/clock-out', protect, clockOut);
router.get('/history', protect,authorize('admin'), getAttendanceHistory);
router.get('/sessions/:employeeId', protect, getEmployeeDailySessions);
module.exports = router;