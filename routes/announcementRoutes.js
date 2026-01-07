const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Announcement = require('../models/Announcement');
const { 
    deleteAnnouncement, 
    searchAnnouncements 
} = require('../controllers/announcementController');
// Admin: Post Announcement
router.post('/', protect, authorize('Admin'), async (req, res) => {
    try {
        const announcement = await Announcement.create({ ...req.body, created_by: req.user.id });
        res.status(201).json({ success: true, data: announcement });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// Everyone: View All
router.get('/', protect, async (req, res) => {
    try {
        // 1. Fetch from database sorted by newest first
        const list = await Announcement.find().sort({ createdAt: -1 });

        // 2. Format the date for the UI
        const formattedList = list.map(item => {
            const dateObj = new Date(item.createdAt || item.created_at);
            
            return {
                id: item._id,
                title: item.title,
                content: item.content,
                is_active: item.is_active,
                // Result: "Oct 13, 2025"
                date: dateObj.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                })
            };
        });

        res.status(200).json({ 
            success: true, 
            count: formattedList.length,
            data: formattedList 
        });
    } catch (err) { 
        res.status(500).json({ 
            success: false, 
            message: "Formatting Error: " + err.message 
        }); 
    }
});

/**
 * @desc    All-in-One Search for Announcements
 * @route   GET /api/admin/announcements/search
 */
router.delete('/:id', protect, authorize('Admin'), deleteAnnouncement);

router.get('/search', protect, authorize('Admin'), searchAnnouncements);
module.exports = router;