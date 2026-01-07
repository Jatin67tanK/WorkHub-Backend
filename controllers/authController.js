const User = require('../models/User');
const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee'); // Import Employee model
// {
//   "username": "admin",
//   "password": "Adminpwd"
// }
exports.login = async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ username });
        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        // 🔍 Find the employee record linked to this user
        const employee = await Employee.findOne({ user_id: user._id });

        const token = jwt.sign(
            { 
                id: user._id, 
                role: user.role,
                employeeId: employee ? employee._id : null // Add this!
            }, 
            process.env.JWT_SECRET, 
            { expiresIn: '1d' }
        );

        res.json({ success: true, token });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc    Get current logged in user details
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        // 1. Find the user credentials
        const user = await User.findById(req.user.id).select('-password');
        
        if (!user) {
            return res.status(404).json({ 
                success: false, 
                message: "User not found." 
            });
        }

        // 2. Find the associated employee profile
        const employee = await Employee.findOne({ user_id: user._id })
                                      .populate('department', 'dept_name');

        // 3. Send professional structured response
        res.status(200).json({
            success: true,
            data: {
                user_id: user._id,
                username: user.username,
                role: user.role,
                full_name: employee ? employee.full_name : "System User",
                // ✅ FIX: Email comes from Employee profile, not User
                email: employee ? employee.email : "N/A", 
                // ✅ FIX: Use 'employee' variable (instance), not 'Employee' (model)
                joining_date: employee ? employee.joining_date : null,
                department: employee?.department ? employee.department.dept_name : "Management"
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // 1. Basic Validation
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ 
                success: false, 
                message: "Please provide both current and new password" 
            });
        }

        // 2. Find User (Include password field which is usually hidden)
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // 3. Verify Current Password using your model method
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Current password is incorrect" });
        }

        // 4. Check if New Password is same as Old Password
        const isSame = await user.comparePassword(newPassword);
        if (isSame) {
            return res.status(400).json({ 
                success: false, 
                message: "New password cannot be the same as the current password" 
            });
        }

        // 5. Update Password
        // Note: We assign it directly. The pre('save') hook in your model 
        // will automatically hash it because isModified('password') will be true.
        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: "Password changed successfully! Please log in again with your new password."
        });

    } catch (err) {
        res.status(500).json({ success: false, message: "Server Error: " + err.message });
    }
};