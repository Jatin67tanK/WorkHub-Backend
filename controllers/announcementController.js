const Announcement = require('../models/Announcement');

// Move the search logic here so it can be exported as a function
exports.searchAnnouncements = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query) return res.status(400).json({ success: false, message: "Query required" });

        const results = await Announcement.find({
            $or: [
                { title: { $regex: query, $options: 'i' } },
                { content: { $regex: query, $options: 'i' } }
            ]
        }).populate('created_by', 'full_name');

        res.status(200).json({ success: true, data: results });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};


/**
 * @desc    Delete Announcement by ID
 * @route   DELETE /api/announcements/:id
 * @access  Admin Only
 */
exports.deleteAnnouncement = async (req, res) => {
    try {
        // 1. Find the announcement by ID
        const announcement = await Announcement.findById(req.params.id);

        // 2. Check if it exists
        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: "Announcement not found"
            });
        }

        // 3. Perform the deletion
        await announcement.deleteOne();

        res.status(200).json({
            success: true,
            message: "Announcement deleted successfully",
            data: {}
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Server Error: " + err.message
        });
    }
};