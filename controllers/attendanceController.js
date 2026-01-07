const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

/**
 * @desc    Get Day-wise Attendance with Multi-Session Calculation
 * @route   GET /api/attendance/history
 */
exports.getAttendanceHistory = async (req, res) => {
    try {
        // 1. Find the Employee profile and POPULATE Department
        const employee = await Employee.findOne({ user_id: req.user.id })
                                      .populate('department', 'dept_name');

        if (!employee) {
            return res.status(404).json({ 
                success: false, 
                message: "Employee profile not found." 
            });
        }

        // 2. Fetch all sessions for this employee
        const sessions = await Attendance.find({ 
            employee_id: employee._id 
        }).sort({ attendance_date: -1, clock_in_time: 1 });

        // 3. Group by Date and Include Identity Details
        const dailyRecords = sessions.reduce((acc, session) => {
            if (!session.attendance_date) return acc;

            const dateStr = session.attendance_date.toISOString().split('T')[0];
            
            if (!acc[dateStr]) {
                acc[dateStr] = { 
                    date: dateStr,
                    // 👤 Identity Details (Added here)
                    employee_name: employee.full_name,
                    designation: employee.designation,
                    department: employee.department ? employee.department.dept_name : "N/A",
                    sessions: [], 
                    totalMinutes: 0 
                };
            }

            // Push session-specific data
            acc[dateStr].sessions.push({
                session_id: session._id,
                in: session.clock_in_time,
                out: session.clock_out_time,
                duration: session.session_duration || 0,
                status: session.clock_out_time ? "Completed" : "In Progress"
            });

            acc[dateStr].totalMinutes += (session.session_duration || 0);
            return acc;
        }, {});

        // 4. Send structured response
        res.status(200).json({
            success: true,
            employee_summary: {
                name: employee.full_name,
                dept: employee.department?.dept_name
            },
            data: Object.values(dailyRecords)
        });

    } catch (err) {
        res.status(500).json({ success: false, message: "History Error: " + err.message });
    }

};


exports.getEmployeeDailySessions = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { date } = req.query; // Expecting YYYY-MM-DD

        // 1. Define the Start and End of the requested date
        const searchDate = date ? new Date(date) : new Date();
        const startOfDay = new Date(searchDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(searchDate.setHours(23, 59, 59, 999));

        // 2. Fetch all attendance logs for that employee on that day
        const sessions = await Attendance.find({
            employee_id: employeeId,
            attendance_date: { $gte: startOfDay, $lte: endOfDay }
        }).sort({ clock_in_time: 1 }); // Sort by time (Session 1, Session 2...)

        // 3. Format data and calculate durations
        let totalMinutes = 0;

        const sessionHistory = sessions.map((session, index) => {
            const durationMin = session.session_duration || 0;
            totalMinutes += durationMin;

            // Format duration string (e.g., "4h 00m")
            const hours = Math.floor(durationMin / 60);
            const mins = durationMin % 60;

            return {
                sessionName: `Session ${index + 1}`,
                clockIn: session.clock_in_time, // Frontend will format to "08:00 AM"
                clockOut: session.clock_out_time || "In Progress",
                duration: `${hours}h ${mins.toString().padStart(2, '0')}m`
            };
        });

        // 4. Calculate Total Working Hours
        const totalH = Math.floor(totalMinutes / 60);
        const totalM = totalMinutes % 60;

        res.status(200).json({
            success: true,
            date: startOfDay.toISOString().split('T')[0],
            data: {
                sessions: sessionHistory,
                totalWorkingHours: `${totalH}h ${totalM.toString().padStart(2, '0')}m`
            }
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Clock In - Starts a new session for the employee
 * @route   POST /api/attendance/clock-in
 */
exports.clockIn = async (req, res) => {
    try {
        // Find Employee linked to User ID
        const employee = await Employee.findOne({ user_id: req.user.id });

        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee profile not found" });
        }

        // Check for active session
        const activeSession = await Attendance.findOne({ 
            employee_id: employee._id, 
            clock_out_time: null 
        });

        if (activeSession) {
            return res.status(400).json({ success: false, message: "Already clocked in!" });
        }

        const newSession = new Attendance({
            employee_id: employee._id,
            attendance_date: new Date().setHours(0,0,0,0),
            clock_in_time: new Date()
        });

        await newSession.save();
        res.status(201).json({ success: true, data: newSession });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Clock Out - Ends the current session and calculates duration
 * @route   POST /api/attendance/clock-out
 */
exports.clockOut = async (req, res) => {
    try {
        // Find Employee linked to User ID
        const employee = await Employee.findOne({ user_id: req.user.id });

        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee profile not found" });
        }

        const session = await Attendance.findOne({ 
            employee_id: employee._id, 
            clock_out_time: null 
        });

        if (!session) {
            return res.status(400).json({ success: false, message: "No active session found" });
        }

        session.clock_out_time = new Date();
        
        // Calculate duration in minutes
        const diff = Math.abs(session.clock_out_time - session.clock_in_time);
        session.session_duration = Math.floor((diff / 1000) / 60);

        await session.save();
        res.status(200).json({ success: true, data: session });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};



