const mongoose = require('mongoose');

const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

// ServiceRequests collection
const serviceRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, unique: true }, // human friendly id e.g. REQ-101
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Submitted' },
  },
  { timestamps: true } // adds createdAt (the request date) and updatedAt
);

// Before saving a NEW request, generate the next REQ-xxx id
serviceRequestSchema.pre('save', async function () {
  if (!this.isNew) return;
  const last = await this.constructor.findOne().sort({ _id: -1 });
  const lastNumber = last ? parseInt(last.requestId.split('-')[1]) : 100;
  this.requestId = 'REQ-' + (lastNumber + 1);
});

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);
module.exports.STATUSES = STATUSES;
module.exports.PRIORITIES = PRIORITIES;
