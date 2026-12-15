const mongoose = require('mongoose');

// Status workflow: Submitted → Assigned → In Progress → Resolved → Closed
const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

// A status may only move one step forward in the workflow
function isValidTransition(from, to) {
  return STATUSES.indexOf(to) === STATUSES.indexOf(from) + 1;
}

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const serviceRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, unique: true }, // e.g. REQ-101
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Submitted' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    history: [historySchema], // timeline used to track the request status
  },
  { timestamps: true }
);

// Generate the next REQ-xxx id for new requests
serviceRequestSchema.pre('save', async function () {
  if (!this.isNew || this.requestId) return;
  const last = await this.constructor.findOne().sort({ _id: -1 });
  const lastNumber = last ? parseInt(last.requestId.split('-')[1]) : 100;
  this.requestId = 'REQ-' + (lastNumber + 1);
});

module.exports = mongoose.model('ServiceRequest', serviceRequestSchema);
module.exports.STATUSES = STATUSES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.isValidTransition = isValidTransition;
