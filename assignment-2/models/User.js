const mongoose = require('mongoose');

// Users collection: the students/staff who submit requests
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: { type: String, enum: ['Student', 'Staff'], default: 'Student' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
