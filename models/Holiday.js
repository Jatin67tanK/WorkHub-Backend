const mongoose = require('mongoose');

const HolidaySchema = new mongoose.Schema({
    holiday_name: { type: String, required: true },
    holiday_date: { type: Date, required: true },
    day: { type: String }, // e.g., "Monday"
    description: String
});

module.exports = mongoose.model('Holiday', HolidaySchema);