    const express = require('express');
    const router = express.Router();
    const { protect, authorize } = require('../middleware/auth');
    const { 
        toggleEmployeeStatus,
        searchEmployees,
        getDashboardStats,
        getAttendanceOverview,
        getAllEmployees,
        addEmployee,
        getAllEmployeesAttendance,
        getBirthdayReport,
        getWorkAnniversaries,
        getBirthdayHighlights,
        getAnniversaryHighlights,
        getEmployeeBasicList,
        searchEmployeeList
    } = require('../controllers/adminController');
    const { searchAnnouncements } = require('../controllers/announcementController');
    const { 
        getAllLeaveRequests, 
        updateLeaveStatus,
        getLeaveById, 
        searchLeaves
    } = require('../controllers/leaveController');
    // Models (Directly used for simple search)
    const Employee = require('../models/Employee');
    router.get('/dashboard', protect, authorize('Admin'), getDashboardStats);
    router.get('/employees/search', protect, authorize('Admin'), async (req, res) => {
        try {
            const { query } = req.query;

            if (!query) {
                return res.status(400).json({ success: false, message: "Search query is required" });
            }

            const results = await Employee.find({
                $or: [
                    { full_name: { $regex: query, $options: 'i' } },
                    { department: { $regex: query, $options: 'i' } }
                ]
            });
            
            res.status(200).json({
                success: true,
                count: results.length,
                data: results
            });
        } catch (err) {
            res.status(500).json({ success: false, message: "Search Error: " + err.message });
        }
    });
    // 2. Define Routes
    router.get('/dashboard', protect, authorize('Admin'), getDashboardStats);
    router.get('/attendance-overview', protect, authorize('Admin'), getAttendanceOverview);
    router.post('/add-employee', protect, authorize('Admin'), addEmployee);
    router.get('/employees', protect, authorize('Admin'), getAllEmployees);
    router.patch('/toggle-status/:id', protect, authorize('Admin'), toggleEmployeeStatus);
    router.get('/search', protect, authorize('Admin'), searchEmployees);
    router.get('/all-attendance', protect, authorize('Admin'), getAllEmployeesAttendance);
   router.get('/leaves/search', protect, authorize('Admin'), searchLeaves); 
router.get('/leaves', protect, authorize('Admin'), getAllLeaveRequests);
router.get('/leaves/:id', protect, authorize('Admin'), getLeaveById);
router.patch('/leaves/:id', protect, authorize('Admin'), updateLeaveStatus);
router.get('/birthdays', protect, getBirthdayReport);
router.get('/anniversaries', protect, getWorkAnniversaries);    
router.get('/highlights/birthdays', protect, getBirthdayHighlights);
router.get('/highlights/anniversaries', protect, getAnniversaryHighlights);
router.get('/announcements/search', protect, authorize('Admin'), searchAnnouncements);
router.get('/employees/list', protect, authorize('Admin'), getEmployeeBasicList);
router.get('/employees/salary/search', protect, authorize('Admin'), searchEmployeeList);



// 4. Edit Employee
// 11. Edit announcement
// 14. Edit holiday
// 16. Edit Salary
// 18. edit policy
  

module.exports = router;