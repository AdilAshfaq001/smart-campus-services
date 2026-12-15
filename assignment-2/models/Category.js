const mongoose = require('mongoose');

// Categories collection: IT Support, Maintenance, Library, ...
const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '' },
});

module.exports = mongoose.model('Category', categorySchema);
