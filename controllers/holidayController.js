const Holiday = require('../models/Holiday');

// Helper function to format holiday data with "Day" name
const formatHoliday = (list) => list.map(h => ({
    _id: h._id,
    holiday_name: h.holiday_name,
    holiday_date: h.holiday_date,
    day: new Date(h.holiday_date).toLocaleDateString('en-US', { weekday: 'long' }),
    description: h.description
}));

/**
 * @desc    Get All Holidays (General List) with Pagination
 * @route   GET /api/holidays?page=1&limit=10
 */
exports.getAllHolidays = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const total = await Holiday.countDocuments();
        const holidays = await Holiday.find()
            .sort({ holiday_date: 1 })
            .skip(skip)
            .limit(limit);

        res.json({
            success: true,
            pagination: { total, page, limit, pages: Math.ceil(total / limit) },
            data: formatHoliday(holidays)
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Get Holidays by Year with Pagination
 * @route   GET /api/holidays/year/:year?page=1&limit=5
 */
exports.getHolidaysByYear = async (req, res) => {
    try {
        const { year } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const startOfYear = new Date(`${year}-01-01`);
        const endOfYear = new Date(`${year}-12-31T23:59:59`);

        const query = { holiday_date: { $gte: startOfYear, $lte: endOfYear } };

        const total = await Holiday.countDocuments(query);
        const list = await Holiday.find(query)
            .sort({ holiday_date: 1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            pagination: { total, page, limit, pages: Math.ceil(total / limit) },
            data: formatHoliday(list)
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Get Holidays by Date Range with Pagination
 * @route   GET /api/holidays/range?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=5
 */
exports.getHolidaysByRange = async (req, res) => {
    try {
        const { from, to } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        if (!from || !to) {
            return res.status(400).json({ success: false, message: "Provide 'from' and 'to' dates" });
        }

        const query = { holiday_date: { $gte: new Date(from), $lte: new Date(to) } };

        const total = await Holiday.countDocuments(query);
        const list = await Holiday.find(query)
            .sort({ holiday_date: 1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            pagination: { total, page, limit, pages: Math.ceil(total / limit) },
            data: formatHoliday(list)
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};