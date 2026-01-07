const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getUpcomingCelebrations, getBirthdayReport, getAnniversaryReport, getMyProfileSummary } = require('../controllers/employeeController');

// Main celebration API for the Dashboard
router.get('/celebrations', protect, getUpcomingCelebrations);
router.get('/birthday-report', protect, getBirthdayReport);
// Separate API for Work Anniversary reporting
router.get('/anniversary-report', protect, getAnniversaryReport);
router.get('/my-profile-summary', protect, getMyProfileSummary);
module.exports = router;