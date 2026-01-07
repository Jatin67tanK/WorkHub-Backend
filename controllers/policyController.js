const Policy = require('../models/Policy');

exports.getPolicyById = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Fetch the policy by its MongoDB unique ID
        const policy = await Policy.findById(id);

        // 2. Error Handling: Check if policy exists
        if (!policy) {
            return res.status(404).json({ 
                success: false, 
                message: "Policy not found with the provided ID" 
            });
        }

        // 3. Format Date for UI (e.g., Oct 13, 2025)
        const formattedPolicy = {
            _id: policy._id,
            title: policy.title,
            content: policy.content,
            last_updated: new Date(policy.updated_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            })
        };

        res.status(200).json({ 
            success: true, 
            data: formattedPolicy 
        });

    } catch (err) {
        // Handle Invalid ObjectID errors
        if (err.kind === 'ObjectId') {
            return res.status(400).json({ success: false, message: "Invalid Policy ID format" });
        }
        res.status(500).json({ success: false, message: "Server Error: " + err.message });
    }
};

exports.getAllPolicy = async (req, res) => {
    try {
        const policies = await Policy.find().sort({ title: 1 });
        res.json({ success: true, data: policies });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.addPolicy =  async (req, res) => {
    try {
        const policy = await Policy.create(req.body);
        res.status(201).json({ success: true, data: policy });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

/**
 * @desc    Search Policies by Title or Content
 * @route   GET /api/policies/search?query=leave
 * @access  Private
 */
exports.searchPolicies = async (req, res) => {
    try {
        const { query } = req.query;

        // 1. If no query, return empty or all (depending on UI preference)
        if (!query) {
            const allPolicies = await Policy.find().sort({ updated_at: -1 });
            return res.status(200).json({ success: true, count: allPolicies.length, data: allPolicies });
        }

        // 2. Create a Case-Insensitive Regex
        const searchRegex = new RegExp(query, 'i');

        // 3. Perform Search on Title and Content
        const results = await Policy.find({
            $or: [
                { title: searchRegex },
                { content: searchRegex }
            ]
        }).sort({ updated_at: -1 });

        // 4. Format for professional documentation display
        const formattedResults = results.map(policy => ({
            id: policy._id,
            title: policy.title,
            content_preview: policy.content.substring(0, 100) + "...", // Short snippet for UI
            last_updated: new Date(policy.updated_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            })
        }));

        res.status(200).json({
            success: true,
            count: formattedResults.length,
            data: formattedResults
        });
    } catch (err) {
        res.status(500).json({ 
            success: false, 
            message: "Policy Search Error: " + err.message 
        });
    }
};

