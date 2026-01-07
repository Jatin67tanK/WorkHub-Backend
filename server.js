require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// 1. Initialize App & Database
const app = express();
connectDB();

// 2. Global Middleware
app.use(cors()); // Allows Angular/React frontend to connect
app.use(express.json()); // Parses incoming JSON requests

// 3. 📂 API Route Registration
// --- Authentication & Setup ---
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/seed', require('./routes/seedRoutes'));

// --- Employee Core Features ---
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/leaves', require('./routes/leaveRoutes'));
app.use('/api/finance', require('./routes/financeRoutes'));

app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));
app.use('/api/policies', require('./routes/policyRoutes'));
app.use('/api/holidays', require('./routes/holidayRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/departments', require('./routes/deptRoutes'));
// Ensure these lines are present in your server.js
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/announcements', require('./routes/announcementRoutes'));

// 4. 🛡️ Global Error Handling Middleware
// This catches any error in your routes so the server doesn't stop
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
});

// 5. Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`
    ✅ WORKHUB BACKEND IS LIVE
    🚀 Port: ${PORT}
    📅 Mode: ${process.env.NODE_ENV || 'Development'}
    -------------------------------------------
    `);
});