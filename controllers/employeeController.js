const Employee = require('../models/Employee');

/**
 * @desc    Get Upcoming Celebrations within the next 30 days
 * @route   GET /api/employees/celebrations
 */
exports.getUpcomingCelebrations = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Normalize time for accurate calculation

        const employees = await Employee.find()
            .populate('department', 'dept_name')
            .select('full_name date_of_birth department');

        // 1. Process all employees to find their next occurrence
        const upcoming = employees.map(emp => {
            const dob = new Date(emp.date_of_birth);
            
            // Create a date for this event in the current year
            let nextEvent = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());

            // 🚨 LOGIC: If the date has already passed this year, look at next year
            if (nextEvent < today) {
                nextEvent.setFullYear(today.getFullYear() + 1);
            }

            // Calculate difference in days
            const diffTime = nextEvent.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            return {
                id: emp._id,
                name: emp.full_name,
                department: emp.department ? emp.department.dept_name : "General",
                event_date: `${dob.toLocaleString('default', { month: 'short' })} ${dob.getDate().toString().padStart(2, '0')}`,
                days_remaining: diffDays,
                // Match the UI labels in image_a66be2.png
                label: diffDays === 0 ? "Today" : diffDays === 1 ? "Tomorrow" : `In ${diffDays} days`
            };
        })
        // 2. Filter: Only show events within the next 30 days
        .filter(event => event.days_remaining <= 30)
        // 3. Sort: Closest date first
        .sort((a, b) => a.days_remaining - b.days_remaining);

        res.status(200).json({
            success: true,
            count: upcoming.length,
            data: upcoming
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
/**
 * @desc    Get Employee Birthday Report by Date Range
 * @route   GET /api/employees/birthday-report?from=YYYY-MM-DD&to=YYYY-MM-DD
 * @access  Private (Admin/HR)
 */
exports.getBirthdayReport = async (req, res) => {
    try {
        // 1. Extract Filter & Pagination Params
        const { from, to } = req.query; // Expecting YYYY-MM-DD
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        let query = {};

        // 2. Advanced Logic for Date Range Filtering (Day & Month)
        if (from && to) {
            const startDate = new Date(from);
            const endDate = new Date(to);

            const startMonth = startDate.getMonth() + 1;
            const startDay = startDate.getDate();
            const endMonth = endDate.getMonth() + 1;
            const endDay = endDate.getDate();

            // Match month and day regardless of the original birth year
            query.$expr = {
                $and: [
                    {
                        $or: [
                            { $gt: [{ $month: "$date_of_birth" }, startMonth] },
                            {
                                $and: [
                                    { $eq: [{ $month: "$date_of_birth" }, startMonth] },
                                    { $gte: [{ $dayOfMonth: "$date_of_birth" }, startDay] }
                                ]
                            }
                        ]
                    },
                    {
                        $or: [
                            { $lt: [{ $month: "$date_of_birth" }, endMonth] },
                            {
                                $and: [
                                    { $eq: [{ $month: "$date_of_birth" }, endMonth] },
                                    { $lte: [{ $dayOfMonth: "$date_of_birth" }, endDay] }
                                ]
                            }
                        ]
                    }
                ]
            };
        }

        // 3. Execute Query with Population and Pagination
        const total = await Employee.countDocuments(query);
        const employees = await Employee.find(query)
            .populate('department', 'dept_name')
            .sort({ date_of_birth: 1 })
            .skip(skip)
            .limit(limit);

        const today = new Date();
        const currentYear = today.getFullYear();

        // 4. Format Results for Professional Documentation Structure
        const formattedData = employees.map(emp => {
            const dob = new Date(emp.date_of_birth);
            
            // Calculate next occurrence
            let nextBday = new Date(currentYear, dob.getMonth(), dob.getDate());
            if (nextBday < today) {
                nextBday.setFullYear(currentYear + 1);
            }

            const diffDays = Math.ceil((nextBday - today) / (1000 * 60 * 60 * 24));
            const ageTurning = nextBday.getFullYear() - dob.getFullYear();

            return {
                id: emp._id,
                employee_name: emp.full_name,
                department: emp.department?.dept_name || 'Unassigned',
                original_dob: dob.toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                }),
                age_turning: ageTurning,
                countdown: diffDays === 0 ? "Today" : `${diffDays} days to go`
            };
        });

        res.status(200).json({
            success: true,
            pagination: {
                total_records: total,
                current_page: page,
                total_pages: Math.ceil(total / limit)
            },
            data: formattedData
        });

    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Birthday Report Error: " + err.message 
        });
    }
};
/**
 * @desc    Get Current Login Employee (Status, Shift, Salary)
 * @route   GET /api/employees/my-profile-summary
 * @access  Private
 */
exports.getMyProfileSummary = async (req, res) => {
    try {
        // 1. Find the employee based on the logged-in user's ID
        // We select only the specific fields required for this component
        const employee = await Employee.findOne({ user_id: req.user.id })
            .select('full_name is_active shift_type salary_per_annum')
            .populate('department', 'dept_name');

        if (!employee) {
            return res.status(404).json({ 
                success: false, 
                message: "Employee profile not found" 
            });
        }

        // 2. Format the response for a clean UI integration
        res.status(200).json({
            success: true,
            data: {
                id: employee._id,
                // name: employee.full_name,
                status: employee.is_active ? "Active" : "Inactive",
                shift: employee.shift_type,
                // Formatting salary for professional display (e.g., 1,200,000)
                salary: employee.salary_per_annum,
                formatted_salary: employee.salary_per_annum.toLocaleString('en-IN', {
                    style: 'currency',  
                    currency: 'INR',
                    maximumFractionDigits: 0
                }),
                department: employee.department?.dept_name || 'N/A'
            }
        });

    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Server Error: " + err.message 
        });
    }
};  

/**
 * @desc    Get Employee Work Anniversary Report by Date Range
 * @route   GET /api/employees/anniversary-report?from=YYYY-MM-DD&to=YYYY-MM-DD
 * @access  Private (Admin/HR)
 */
exports.getAnniversaryReport = async (req, res) => {
    try {
        // 1. Extract Filter & Pagination Params
        const { from, to } = req.query; // Expecting YYYY-MM-DD
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        let query = {};

        // 2. Logic for Date Range Filtering (Day & Month of joining_date)
        if (from && to) {
            const startDate = new Date(from);
            const endDate = new Date(to);

            const startMonth = startDate.getMonth() + 1;
            const startDay = startDate.getDate();
            const endMonth = endDate.getMonth() + 1;
            const endDay = endDate.getDate();

            // Match month and day regardless of the original joining year
            query.$expr = {
                $and: [
                    {
                        $or: [
                            { $gt: [{ $month: "$joining_date" }, startMonth] },
                            {
                                $and: [
                                    { $eq: [{ $month: "$joining_date" }, startMonth] },
                                    { $gte: [{ $dayOfMonth: "$joining_date" }, startDay] }
                                ]
                            }
                        ]
                    },
                    {
                        $or: [
                            { $lt: [{ $month: "$joining_date" }, endMonth] },
                            {
                                $and: [
                                    { $eq: [{ $month: "$joining_date" }, endMonth] },
                                    { $lte: [{ $dayOfMonth: "$joining_date" }, endDay] }
                                ]
                            }
                        ]
                    }
                ]
            };
        }

        // 3. Execute Query
        const total = await Employee.countDocuments(query);
        const employees = await Employee.find(query)
            .populate('department', 'dept_name')
            .sort({ joining_date: 1 })
            .skip(skip)
            .limit(limit);

        const today = new Date();
        const currentYear = today.getFullYear();

        // 4. Format Results for HR Documentation Structure
        const formattedData = employees.map(emp => {
            const joining = new Date(emp.joining_date);
            
            // Calculate next anniversary occurrence
            let nextAnniversary = new Date(currentYear, joining.getMonth(), joining.getDate());
            if (nextAnniversary < today) {
                nextAnniversary.setFullYear(currentYear + 1);
            }

            const diffDays = Math.ceil((nextAnniversary - today) / (1000 * 60 * 60 * 24));
            // Calculate years of service completing on this upcoming anniversary
            const yearsCompleted = nextAnniversary.getFullYear() - joining.getFullYear();

            return {
                id: emp._id,
                employee_name: emp.full_name,
                department: emp.department?.dept_name || 'Unassigned',
                joining_date: joining.toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric', 
                    year: 'numeric' 
                }),
                milestone: `${yearsCompleted} Year(s)`,
                status: diffDays === 0 ? "Celebrating Today!" : `${diffDays} days remaining`
            };
        });

        res.status(200).json({
            success: true,
            pagination: {
                total_records: total,
                current_page: page,
                total_pages: Math.ceil(total / limit)
            },
            data: formattedData
        });

    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Anniversary Report Error: " + err.message 
        });
    }
};