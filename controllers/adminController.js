const User = require('../models/User'); 
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');


// 📊 1. Get Summary Stats for Dashboard Cards
exports.getDashboardStats = async (req, res) => {
    try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const shiftStart = new Date();
        shiftStart.setHours(9, 5, 0, 0); // 9:05 AM Grace Period

        const totalEmployees = await Employee.countDocuments({ is_active: true });
        
        const presentToday = await Attendance.countDocuments({
            clock_in_time: { $gte: todayStart, $lte: todayEnd }
        });

        const onTimeToday = await Attendance.countDocuments({
            clock_in_time: { $gte: todayStart, $lte: shiftStart }
        });

        const onLeaveToday = await Leave.countDocuments({
            status: 'Approved',
            from_date: { $lte: todayEnd },
            to_date: { $gte: todayStart }
        });

        let onTimePercentage = totalEmployees > 0 ? (onTimeToday / totalEmployees) * 100 : 0;

        res.status(200).json({
            success: true,
            data: {
                totalEmployees,
                presentToday,
                onTimePercentage: onTimePercentage.toFixed(2) + "%",
                onLeaveToday,
                absentToday: Math.max(0, totalEmployees - presentToday - onLeaveToday)
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// 📋 2. Get Employee Attendance List for Tables
exports.getAttendanceOverview = async (req, res) => {
    try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const employees = await Employee.find({ is_active: true })
            .populate('department', 'dept_name')
            .select('full_name designation department');

        const attendanceRecords = await Attendance.find({
            clock_in_time: { $gte: todayStart, $lte: todayEnd }
        });

        const overview = employees.map(emp => {
            const record = attendanceRecords.find(att => 
                att.employee_id.toString() === emp._id.toString()
            );

            return {
                id: emp._id,
                name: emp.full_name,
                designation: emp.designation,
                department: emp.department ? emp.department.dept_name : 'N/A',
                checkInTime: record ? record.clock_in_time : null,
                status: record ? 'Present' : 'Absent'
            };
        });

        res.status(200).json({ success: true, count: overview.length, data: overview });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// 👤 3. Add Employee (Transaction: User + Employee)
exports.addEmployee = async (req, res) => {
    try {
        const {
            username, password,
            full_name, department, designation, date_of_birth,
            shift_type, joining_date, salary_per_annum, is_active
        } = req.body;
// 1. 📧 AUTO-GENERATE EMAIL
        // Logic: Lowercase name, replace spaces with dots, add @workhub.com
        const generatedEmail = full_name.toLowerCase().trim().split(/\s+/).join('.') + '@workhub.com';

        const userExists = await User.findOne({ username });
        if (userExists) {
            return res.status(400).json({ success: false, message: "Username already taken" });
        }

        // Create login credentials
        const newUser = await User.create({
            username,
            password,
            role: 'Employee',
            status: is_active ? 'Active' : 'Inactive'
        });

        // Create profile linked to user
        const newEmployee = await Employee.create({
            user_id: newUser._id,
            full_name,
            email: generatedEmail, 
            department, // Must be ID from dropdown
            designation,
            date_of_birth,
            joining_date,
            shift_type,
            salary_per_annum,
            is_active
        });

        res.status(201).json({
            success: true,
            message: "Employee and User created successfully!",
            data: { username: newUser.username, employee: newEmployee.full_name }
        });

    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Get List of All Employees with full details
 * @route   GET /api/admin/employees
 * @access  Private (Admin Only)
 */
/**
 * @desc    Get All Employees with Account Details
 * @route   GET /api/admin/employees
 */
exports.getAllEmployees = async (req, res) => {
    try {
        // 1. Fetch employees and include the 'password' field from User
        // We must explicitly ask for '+password' because it's usually hidden
        const employees = await Employee.find()
            .populate('department', 'dept_name')
            .populate({
                path: 'user_id',
                select: 'status password username' // Pulling password from User model
            });

        // 2. Format the data
        const employeeList = employees.map(emp => {
            // NOTE: This will return the HASHED string (e.g., $2a$10...)
            // Because Bcrypt is a one-way street, it cannot be 'decoded'.
            const passwordValue = emp.user_id ? emp.user_id.password : "N/A";

            return {
                id: emp._id,
                name: emp.full_name,
                username: emp.user_id?.username || "N/A",
                email: emp.email || "N/A",
                department: emp.department ? emp.department.dept_name : "Unassigned",
                designation: emp.designation,
                shift_type: emp.shift_type,
                status: emp.user_id ? emp.user_id.status : "Inactive",
                // This will show the Bcrypt hash
                password_display: passwordValue 
            };
        });

        res.status(200).json({
            success: true,
            count: employeeList.length,
            data: employeeList
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.toggleEmployeeStatus = async (req, res) => {
    try {
        // 1. Find the Employee first
        const employee = await Employee.findById(req.params.id);
        
        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee not found" });
        }

        // 2. Determine the new status
        const newIsActiveStatus = !employee.is_active;
        const newUserStatus = newIsActiveStatus ? 'Active' : 'Inactive';

        // 3. Update Employee Collection
        employee.is_active = newIsActiveStatus;
        await employee.save();

        // 4. Update linked User Collection status
        await User.findByIdAndUpdate(employee.user_id, {
            status: newUserStatus
        });

        res.status(200).json({
            success: true,
            message: `Employee status updated to ${newUserStatus}`,
            data: {
                full_name: employee.full_name,
                is_active: employee.is_active,
                user_status: newUserStatus
            }
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Search Employees by Name, Email, or Designation
 * @route   GET /api/admin/search?query=abc
 * @access  Private (Admin Only)
 */
exports.searchEmployees = async (req, res) => {
    try {
        const { query } = req.query;

        // If no query is provided, return an empty list or all employees
        if (!query) {
            return res.status(200).json({ success: true, count: 0, data: [] });
        }

        // 1. Create a Case-Insensitive Regular Expression
        const searchRegex = new RegExp(query, 'i');

        // 2. Perform the Search across multiple fields
        const results = await Employee.find({
            $or: [
                { full_name: searchRegex },
                { email: searchRegex },
                { designation: searchRegex }
            ]
        })
        .populate('department', 'dept_name') // Fetch human-readable dept name
        .populate('user_id', 'status');      // Fetch account status

        // 3. Format the data for the Frontend Table
        const formattedResults = results.map(emp => ({
            id: emp._id,
            name: emp.full_name,
            email: emp.email,
            department: emp.department ? emp.department.dept_name : 'N/A',
            designation: emp.designation,
            status: emp.user_id ? emp.user_id.status : 'Inactive',
            is_active: emp.is_active
        }));

        res.status(200).json({
            success: true,
            count: formattedResults.length,
            data: formattedResults
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getAllEmployeesAttendance = async (req, res) => {
    try {
        // 1. Fetch all records and link Employee/Department info
        const sessions = await Attendance.find()
            .populate({
                path: 'employee_id',
                select: 'full_name designation',
                populate: { path: 'department', select: 'dept_name' }
            })
            .sort({ attendance_date: -1, clock_in_time: -1 });

        // 2. Group by Employee + Date to create the table rows
        const groupedRecords = sessions.reduce((acc, session) => {
            if (!session.employee_id) return acc;

            const empId = session.employee_id._id.toString();
            const dateStr = session.attendance_date.toISOString().split('T')[0];
            const groupKey = `${empId}_${dateStr}`;

            if (!acc[groupKey]) {
                acc[groupKey] = {
                    employee_name: session.employee_id.full_name,
                    designation: session.employee_id.designation,
                    department: session.employee_id.department ? session.employee_id.department.dept_name : "N/A",
                    date: dateStr,
                    total_minutes: 0,
                    sessions: []
                };
            }

            // 3. Add session details for the day
            acc[groupKey].sessions.push({
                clock_in: session.clock_in_time,
                clock_out: session.clock_out_time || "In Progress",
                duration: session.session_duration || 0,
                status: session.clock_out_time ? "Completed" : "Active"
            });

            acc[groupKey].total_minutes += (session.session_duration || 0);
            return acc;
        }, {});

        // 4. Format for Frontend
        const finalData = Object.values(groupedRecords).map(record => {
            const hours = Math.floor(record.total_minutes / 60);
            const mins = record.total_minutes % 60;
            return {
                ...record,
                total_hours_formatted: `${hours}h ${mins.toString().padStart(2, '0')}m`
            };
        });

        res.status(200).json({ success: true, count: finalData.length, data: finalData });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Get Paginated Employee Birthdays
 * @route   GET /api/admin/birthdays
 */
exports.getBirthdayReport = async (req, res) => {
    try {
        // 1. Get Pagination Parameters from Query String
        const page = parseInt(req.query.page) || 1; 
        const limit = parseInt(req.query.limit) || 5; // Default to 5 rows as requested
        const skip = (page - 1) * limit;

        // 2. Build Filter Object (Date Range)
        const { from, to } = req.query;
        let query = { is_active: true };

        // 3. Get Total Count for Pagination Metadata
        const totalEmployees = await Employee.countDocuments(query);

        // 4. Fetch Paginated Data
        const employees = await Employee.find(query)
            .select('full_name date_of_birth department designation')
            .populate('department', 'dept_name')
            .skip(skip) // Skip previous pages
            .limit(limit); // Get only 5 rows

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const currentYear = today.getFullYear();

        // 5. Format Data and Calculate Age
        const birthdayData = employees.map(emp => {
            if (!emp.date_of_birth) return null;
            
            const dob = new Date(emp.date_of_birth);
            const thisYearBirthday = new Date(currentYear, dob.getMonth(), dob.getDate());
            
            if (thisYearBirthday < today) {
                thisYearBirthday.setFullYear(currentYear + 1);
            }

            const diffTime = thisYearBirthday.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            const ageTurning = thisYearBirthday.getFullYear() - dob.getFullYear();

            return {
                id: emp._id,
                employee_name: emp.full_name,
                department: emp.department?.dept_name || 'N/A',
                date_of_birth: dob.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                age_turning: ageTurning,
                days_remaining: diffDays,
                remaining_label: diffDays === 0 ? "Today 🎂" : `In ${diffDays} days`
            };
        }).filter(item => item !== null);

        // 6. Return Data with Pagination Info
        res.status(200).json({
            success: true,
            pagination: {
                total: totalEmployees,
                page: page,
                limit: limit,
                pages: Math.ceil(totalEmployees / limit) // Total pages available
            },
            data: birthdayData
        });

    } catch (err) {
        res.status(500).json({ success: false, message: "Pagination Error: " + err.message });
    }
};


/**
 * @desc    Get Filtered & Paginated Employee Birthdays
 * @route   GET /api/admin/birthdays
 */
exports.getBirthdayReport = async (req, res) => {
    try {
        // 1. Get Filter & Pagination Params
        const { from, to } = req.query; // Expecting YYYY-MM-DD
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;
        const skip = (page - 1) * limit;

        let query = { is_active: true };

        // 2. Logic for Date Range Filtering
        if (from && to) {
            const startDate = new Date(from);
            const endDate = new Date(to);

            const startMonth = startDate.getMonth() + 1;
            const startDay = startDate.getDate();
            const endMonth = endDate.getMonth() + 1;
            const endDay = endDate.getDate();

            // Match month and day regardless of birth year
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

        // 3. Execute Query with Pagination
        const total = await Employee.countDocuments(query);
        const employees = await Employee.find(query)
            .populate('department', 'dept_name')
            .sort({ date_of_birth: 1 })
            .skip(skip)
            .limit(limit);

        const today = new Date();
        const currentYear = today.getFullYear();

        // 4. Format Results for UI
        const data = employees.map(emp => {
            const dob = new Date(emp.date_of_birth);
            const thisYearBday = new Date(currentYear, dob.getMonth(), dob.getDate());
            const ageTurning = currentYear - dob.getFullYear();

            return {
                id: emp._id,
                employee_name: emp.full_name,
                department: emp.department?.dept_name || 'N/A',
                date_of_birth: dob.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                age_turning: ageTurning,
                status_label: `In ${Math.ceil((thisYearBday - today) / (1000 * 60 * 60 * 24))} days`
            };
        });

        res.status(200).json({
            success: true,
            pagination: { total, page, limit, pages: Math.ceil(total / limit) },
            data
        });

    } catch (err) {
        res.status(500).json({ success: false, message: "Filter Error: " + err.message });
    }
};


/**
 * @desc    Get Paginated & Filtered Work Anniversaries
 * @route   GET /api/admin/anniversaries
 */
exports.getWorkAnniversaries = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;
        const skip = (page - 1) * limit;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const currentYear = today.getFullYear();

        const allEmployees = await Employee.find({ is_active: true })
            .populate('department', 'dept_name')
            .select('full_name joining_date department');

        let anniversaryData = allEmployees.map(emp => {
            const joinDate = new Date(emp.joining_date);
            // anniversaryThisYear is the day/month they joined, but in 2026
            let anniversaryDate = new Date(currentYear, joinDate.getMonth(), joinDate.getDate());

            // 1. Calculate Years Completed
            let yearsCompleted = currentYear - joinDate.getFullYear();

            // 2. Adjust if the anniversary hasn't happened yet OR if joined this year
            if (anniversaryDate < today) {
                // If it passed, the NEXT one is next year
                anniversaryDate.setFullYear(currentYear + 1);
                // If they joined in 2026, they haven't finished a year yet
                if (joinDate.getFullYear() === currentYear) {
                    yearsCompleted = 0; 
                } else {
                    yearsCompleted += 1; // They are turning X+1 years old
                }
            }

            const diffDays = Math.ceil((anniversaryDate - today) / (1000 * 60 * 60 * 24));

            return {
                id: emp._id,
                employee_name: emp.full_name,
                department: emp.department?.dept_name || 'N/A',
                joining_date: joinDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                milestone: yearsCompleted === 0 ? "New Joiner" : `${yearsCompleted} Year${yearsCompleted > 1 ? 's' : ''}`,
                days_remaining: diffDays,
                status_label: diffDays === 0 ? "Today 🎉" : `In ${diffDays} days`,
                sortDate: anniversaryDate
            };
        });

        // Sort by nearest date first
        anniversaryData.sort((a, b) => a.days_remaining - b.days_remaining);

        res.status(200).json({
            success: true,
            pagination: { total: anniversaryData.length, page, limit, pages: Math.ceil(anniversaryData.length / limit) },
            data: anniversaryData.slice(skip, skip + limit)
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};



/**
 * @desc    Get Top 3 Upcoming Birthdays for Cards
 * @route   GET /api/admin/highlights/birthdays
 */
exports.getBirthdayHighlights = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const currentYear = today.getFullYear();

        const employees = await Employee.find({ is_active: true })
            .populate('department', 'dept_name')
            .select('full_name date_of_birth department');

        const highlights = employees
            .filter(emp => emp.date_of_birth)
            .map(emp => {
                const dob = new Date(emp.date_of_birth);
                let nextBday = new Date(currentYear, dob.getMonth(), dob.getDate());
                
                // If birthday passed this year, look at next year
                if (nextBday < today) nextBday.setFullYear(currentYear + 1);

                const diffDays = Math.ceil((nextBday - today) / (1000 * 60 * 60 * 24));

                return {
                    name: emp.full_name,
                    dept: emp.department?.dept_name || 'N/A',
                    // Format: "October 28th"
                    display_date: dob.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
                    days_away: diffDays,
                    status_label: diffDays === 0 ? "Today 🎂" : `In ${diffDays} days`
                };
            })
            .sort((a, b) => a.days_away - b.days_away)
            .slice(0, 3); // Only top 3

        res.status(200).json({ success: true, data: highlights });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Get Top 3 Upcoming Anniversaries for Cards
 * @route   GET /api/admin/highlights/anniversaries
 */
exports.getAnniversaryHighlights = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const currentYear = today.getFullYear();

        const employees = await Employee.find({ is_active: true })
            .populate('department', 'dept_name')
            .select('full_name joining_date department');

        const highlights = employees
            .filter(emp => emp.joining_date)
            .map(emp => {
                const joinDate = new Date(emp.joining_date);
                let nextAnniv = new Date(currentYear, joinDate.getMonth(), joinDate.getDate());
                
                if (nextAnniv < today) nextAnniv.setFullYear(currentYear + 1);

                const diffDays = Math.ceil((nextAnniv - today) / (1000 * 60 * 60 * 24));
                
                // Calculate Milestone (e.g., 3 Years)
                let years = nextAnniv.getFullYear() - joinDate.getFullYear();
                
                // Fix for new joiners in the current year
                if (joinDate.getFullYear() === currentYear && nextAnniv.getFullYear() === currentYear) {
                    years = 0;
                }

                return {
                    name: emp.full_name,
                    dept: emp.department?.dept_name || 'N/A',
                    // Format: "October 30th"
                    display_date: joinDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }),
                    days_away: diffDays,
                    status_label: diffDays === 0 ? "Today 🎉" : `In ${diffDays} days`,
                    milestone: years === 0 ? "New Joiner" : `${years} Year${years > 1 ? 's' : ''}`
                };
            })
            .sort((a, b) => a.days_away - b.days_away)
            .slice(0, 3); // Only top 3

        res.status(200).json({ success: true, data: highlights });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};


/**
 * @desc    Search Employees (Safe Aggregation Version)
 * @route   GET /api/admin/employees/search?query=keyword
 */
exports.searchEmployeeList = async (req, res) => {
    try {
        const { query } = req.query;

        if (!query) {
            return res.status(400).json({ success: false, message: "Search term is required" });
        }

        // 1. Find employees by Name or Email
        // We search fields that are definitely Strings in your model
        const employees = await Employee.find({
            is_active: true,
            $or: [
                { full_name: { $regex: query, $options: 'i' } },
                { email: { $regex: query, $options: 'i' } }
            ]
        })
        .populate('department', 'dept_name') // Join Department data
        .select('full_name email department salary_per_annum');

        // 2. Format the response for your table
        const formattedData = employees.map(emp => ({
            id: emp._id,
            name: emp.full_name,
            email: emp.email || 'N/A',
            department: emp.department?.dept_name || 'N/A',
            salary: emp.salary_per_annum ? emp.salary_per_annum.toLocaleString('en-US') : '0'
        }));

        res.status(200).json({
            success: true,
            count: formattedData.length,
            data: formattedData
        });
    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Search Error: " + err.message 
        });
    }
};

/**
 * @desc    Get All Employees List (Initial Load)
 * @route   GET /api/admin/employees/list
 */
exports.getEmployeeBasicList = async (req, res) => {
    try {
        const employees = await Employee.find({ is_active: true })
            .select('full_name email department salary_per_annum')
            .populate('department', 'dept_name');

        const data = employees.map(emp => ({
            id: emp._id,
            name: emp.full_name,
            email: emp.email || 'N/A',
            department: emp.department?.dept_name || 'N/A',
            salary: emp.salary_per_annum ? emp.salary_per_annum.toLocaleString('en-US') : '0',
        }));

        res.status(200).json({ success: true, count: data.length, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};