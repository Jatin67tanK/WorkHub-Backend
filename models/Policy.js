const mongoose = require('mongoose');

const PolicySchema = new mongoose.Schema({
    title: { type: String, required: true },
    content: { type: String, required: true },
    // category: { type: String, enum: ['HR', 'Safety', 'General'], default: 'General' },
    updated_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Policy', PolicySchema);