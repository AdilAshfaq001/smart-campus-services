const ServiceRequest = require('../models/ServiceRequest');
const User = require('../models/User');
const Category = require('../models/Category');
const { isValidTransition, STATUSES } = ServiceRequest;

const populate = [
  { path: 'requester', select: 'name email' },
  { path: 'assignedTo', select: 'name email' },
  { path: 'category', select: 'name icon' },
  { path: 'history.changedBy', select: 'name role' },
];

// GET /api/requests
// Students see only their own requests. Admins see all and can filter.
async function getRequests(req, res) {
  const filter = {};
  if (req.user.role === 'student') filter.requester = req.user.id;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.priority) filter.priority = req.query.priority;

  const requests = await ServiceRequest.find(filter).populate(populate).sort({ createdAt: -1 });
  res.json(requests);
}

// GET /api/requests/:id
async function getRequest(req, res) {
  const request = await ServiceRequest.findById(req.params.id).populate(populate);
  if (!request) return res.status(404).json({ message: 'Request not found' });

  // a student may only open their own request
  if (req.user.role === 'student' && request.requester._id.toString() !== req.user.id) {
    return res.status(403).json({ message: 'You can only view your own requests' });
  }
  res.json(request);
}

// POST /api/requests  (student)
async function createRequest(req, res) {
  const { title, description, category, priority, location } = req.body;

  if (!(await Category.exists({ _id: category }))) {
    return res.status(400).json({ message: 'Category does not exist' });
  }

  const request = await ServiceRequest.create({
    title, description, category, priority, location,
    requester: req.user.id, // owner always comes from the token
    status: 'Submitted',
    history: [{ status: 'Submitted', changedBy: req.user.id, note: 'Request submitted' }],
  });
  await request.populate(populate);
  res.status(201).json(request);
}

// PUT /api/requests/:id  (admin) - update status, assign, change priority
async function updateRequest(req, res) {
  const request = await ServiceRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });

  const { status, assignedTo, priority, note } = req.body;

  // 1. Assign to an administrator
  if (assignedTo) {
    const admin = await User.findOne({ _id: assignedTo, role: 'admin' });
    if (!admin) return res.status(400).json({ message: 'Requests can only be assigned to an administrator' });
    request.assignedTo = admin._id;
  }

  // Assigning a "Submitted" request automatically moves it to "Assigned"
  let newStatus = status;
  if (!newStatus && assignedTo && request.status === 'Submitted') newStatus = 'Assigned';

  // 2. Status workflow check
  if (newStatus && newStatus !== request.status) {
    if (!isValidTransition(request.status, newStatus)) {
      const next = STATUSES[STATUSES.indexOf(request.status) + 1];
      return res.status(400).json({
        message: `Invalid status change: ${request.status} → ${newStatus}`,
        allowedNext: next || 'none (request is closed)',
      });
    }
    if (newStatus === 'Assigned' && !request.assignedTo) {
      return res.status(400).json({ message: 'Assign the request to someone first' });
    }
    request.status = newStatus;
    request.history.push({ status: newStatus, changedBy: req.user.id, note: note || '' });
  }

  // 3. Other editable fields
  if (priority) request.priority = priority;

  await request.save();
  await request.populate(populate);
  res.json(request);
}

// DELETE /api/requests/:id  (admin)
async function deleteRequest(req, res) {
  const request = await ServiceRequest.findByIdAndDelete(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.json({ message: `Request ${request.requestId} deleted` });
}

module.exports = { getRequests, getRequest, createRequest, updateRequest, deleteRequest };
