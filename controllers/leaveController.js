const Leave = require('../models/Leave');
const Employee = require('../models/Employee');

/**
 * @desc    Get All Leave Requests with Formatted Dates (Admin View)
 * @route   GET /api/admin/leaves
 * @access  Private (Admin Only)
 */
exports.getAllLeaveRequests = async (req, res) => {
    try {
        // 1. Fetch all leaves and populate Employee + Department details
        const leaves = await Leave.find()
            .populate({
                path: 'employee_id',
                select: 'full_name designation',
                populate: { path: 'department', select: 'dept_name' }
            })
            .sort({ applied_date: -1 });

        // 2. Format data for the Admin UI
        const formattedLeaves = leaves.map(leave => {
            // Configuration for "Oct 12" format
            const dateOptions = { month: 'short', day: 'numeric' };

            // Convert raw dates to formatted strings (e.g., "Oct 12")
            const formattedFrom = new Date(leave.from_date).toLocaleDateString('en-US', dateOptions);
            const formattedTo = new Date(leave.to_date).toLocaleDateString('en-US', dateOptions);

            // Calculate total days (Difference between dates)
            const diffTime = Math.abs(new Date(leave.to_date) - new Date(leave.from_date));
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

            return {
                id: leave._id,
                employee_name: leave.employee_id?.full_name || "Unknown",
                designation: leave.employee_id?.designation || "N/A",
                department: leave.employee_id?.department?.dept_name || "N/A",
                leave_type: leave.leave_type,
                // --- Professional Date Formatting ---
                from_date: formattedFrom, // Result: "Oct 12"
                to_date: formattedTo,     // Result: "Oct 15"
                total_days: `${diffDays} day${diffDays > 1 ? 's' : ''}`, 
                status: leave.status,
                reason: leave.reason,
                applied_on: leave.applied_date
            };
        });

        res.status(200).json({
            success: true,
            count: formattedLeaves.length,
            data: formattedLeaves
        });

    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Error fetching leave requests: " + err.message 
        });
    }
};
exports.getMyLeaveHistory = async (req, res) => {
    try {
        // 1. Find the Employee profile linked to the user
        const employee = await Employee.findOne({ user_id: req.user.id });
        if (!employee) {
            return res.status(404).json({ success: false, message: "Employee profile not found" });
        }

        const { search, status } = req.query;

        // 2. Build the query object
        let query = { employee_id: employee._id };

        // 🔍 Filter by Status (Approved, Pending, Rejected)
        if (status && status !== 'All') {
            query.status = status;
        }

        // 🔍 Search by Leave Type (Sick, Casual, Earned)
        if (search) {
            query.leave_type = { $regex: search, $options: 'i' };
        }

        // 3. Fetch leaves
        const leaves = await Leave.find(query).sort({ from_date: -1 });

        // 4. Format data for the Frontend Table (Matching your UI Image)
        const leaveList = leaves.map(leave => {
            // Logic to format date range: "Nov 12 - 13, 2023" or "Oct 05, 2023"
            const start = new Date(leave.from_date);
            const end = new Date(leave.to_date);
            
            const month = start.toLocaleString('default', { month: 'short' });
            const year = start.getFullYear();
            
            let durationStr = `${month} ${start.getDate().toString().padStart(2, '0')}`;
            
            if (start.getTime() !== end.getTime()) {
                durationStr += ` - ${end.getDate().toString().padStart(2, '0')}, ${year}`;
            } else {
                durationStr += `, ${year}`;
            }

            return {
                id: leave._id,
                type: `${leave.leave_type} Leave`,
                duration: durationStr,
                status: leave.status // "Approved", "Pending", "Rejected"
            };
        });

        res.status(200).json({
            success: true,
            count: leaveList.length,
            data: leaveList
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.getLeaveStats = async (req, res) => {
    try {
        // 1. Find the Employee profile linked to the user
        const employee = await Employee.findOne({ user_id: req.user.id });
        
        if (!employee) {
            return res.status(404).json({ 
                success: false, 
                message: "Employee profile not found" 
            });
        }

        // 2. Fetch all leave records for this specific employee
        const allLeaves = await Leave.find({ employee_id: employee._id });

        // 3. Calculate Counts (Matching the Stats Cards)
        const stats = {
            TOTAL_REQUESTS: allLeaves.length,
            APPROVED: allLeaves.filter(leave => leave.status === 'Approved').length,
            PENDING: allLeaves.filter(leave => leave.status === 'Pending').length,
            REJECTED: allLeaves.filter(leave => leave.status === 'Rejected').length
        };

        // 4. Return clean JSON response
        res.status(200).json({
            success: true,
            data: stats
        });

    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Error fetching stats: " + err.message 
        });
    }
};
/**
 * @desc    Update Leave Status (Approve/Reject)
 * @route   PATCH /api/admin/leaves/:id
 */
exports.updateLeaveStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!['Approved', 'Rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status" });
        }

        const leave = await Leave.findByIdAndUpdate(
            req.params.id, 
            { status }, 
            { new: true }
        );

        if (!leave) {
            return res.status(404).json({ success: false, message: "Leave request not found" });
        }

        res.status(200).json({ success: true, data: leave });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
exports.getLeaveById = async (req, res) => {
    try {
        const leave = await Leave.findById(req.params.id)
            .populate({
                path: 'employee_id',
                select: 'full_name designation',
                populate: { path: 'department', select: 'dept_name' }
            });

        if (!leave) {
            return res.status(404).json({ success: false, message: "Leave record not found" });
        }

        res.status(200).json({ success: true, data: leave });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};
/**
 * @desc    All-in-One Search (Search by Name, Status, or Type)
 * @route   GET /api/admin/leaves/search
 */
exports.searchLeaves = async (req, res) => {
    try {
        const { query } = req.query; // The search text from frontend

        if (!query) {
            return res.status(400).json({ success: false, message: "Search query is required" });
        }

        // 1. Find employees matching the name first (to get their IDs)
        const employees = await Employee.find({
            full_name: { $regex: query, $options: 'i' }
        }).select('_id');

        const employeeIds = employees.map(emp => emp._id);

        // 2. Search Leaves matching Employee IDs OR Status OR Leave Type
        const results = await Leave.find({
            $or: [
                { employee_id: { $in: employeeIds } },
                { status: { $regex: query, $options: 'i' } },
                { leave_type: { $regex: query, $options: 'i' } }
            ]
        }).populate({
            path: 'employee_id',
            select: 'full_name designation'
        }).sort({ applied_date: -1 });

        // 3. Apply professional date formatting
        const formattedResults = results.map(leave => {
            const dateOptions = { month: 'short', day: 'numeric' };
            return {
                id: leave._id,
                employee_name: leave.employee_id?.full_name || "Unknown",
                leave_type: leave.leave_type,
                from_date: new Date(leave.from_date).toLocaleDateString('en-US', dateOptions),
                to_date: new Date(leave.to_date).toLocaleDateString('en-US', dateOptions),
                status: leave.status
            };
        });

        res.status(200).json({
            success: true,
            count: formattedResults.length,
            data: formattedResults
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

