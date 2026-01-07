const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const { protect } = require('../middleware/auth');

router.get('/birthdays', protect, async (req, res) => {
    try {
        // 1. 🔥 The Fix: Use .populate() to fetch the department name based on the ID
        const employees = await Employee.find({ is_active: true })
            .select('full_name date_of_birth department designation')
            .populate('department', 'dept_name'); // Looks up the Department and only gets 'dept_name'

        const today = new Date();
        const currentMonth = today.getMonth(); 
        const currentDate = today.getDate();   

        const upcoming = employees
            .filter(emp => {
                if (!emp.date_of_birth) return false;
                const dob = new Date(emp.date_of_birth);
                // Matches the month and shows birthdays from today onwards
                return dob.getMonth() === currentMonth && dob.getDate() >= currentDate;
            })
            .map(emp => {
                const dob = new Date(emp.date_of_birth);
                const birthDate = dob.getDate();
                
                // Formatting display date
                let displayDate = "";
                if (birthDate === currentDate) {
                    displayDate = "Today 🎂";
                } else if (birthDate === currentDate + 1) {
                    displayDate = "Tomorrow";
                } else {
                    const monthName = dob.toLocaleString('default', { month: 'short' });
                    displayDate = `${monthName} ${birthDate}`;
                }

                // 2. 🔥 The Fix: Safely access emp.department.dept_name
                const deptName = emp.department ? emp.department.dept_name : 'N/A';

                return {
                    name: emp.full_name,
                    role: `${emp.designation || 'Staff'} (${deptName})`,
                    date: displayDate,
                    sortDay: birthDate 
                };
            })
            .sort((a, b) => a.sortDay - b.sortDay); 

        res.json({ 
            success: true, 
            count: upcoming.length,
            data: upcoming 
        });
    } catch (err) { 
        res.status(500).json({ success: false, message: err.message }); 
    }
});

router.get('/anniversaries', protect, async (req, res) => {
    try {
        const employees = await Employee.find({ is_active: true }, 'full_name joining_date designation');
        const currentMonth = new Date().getMonth();

        const anniversaries = employees.filter(emp => {
            if (!emp.joining_date) return false;
            return new Date(emp.joining_date).getMonth() === currentMonth;
        });

        res.json({ success: true, data: anniversaries });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;