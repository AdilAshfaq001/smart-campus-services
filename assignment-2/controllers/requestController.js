const ServiceRequest = require('../models/ServiceRequest');

// Fields to show instead of raw ObjectIds
const populate = [
  { path: 'requester', select: 'name email type' },
  { path: 'category', select: 'name' },
];

// CREATE  - POST /requests
async function createRequest(req, res) {
  const request = await ServiceRequest.create(req.body);
  await request.populate(populate);
  res.status(201).json(request);
}

// READ ALL - GET /requests  (optional ?status=...)
async function getRequests(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const requests = await ServiceRequest.find(filter).populate(populate).sort({ createdAt: -1 });
  res.json(requests);
}

// READ ONE - GET /requests/:id
async function getRequestById(req, res) {
  const request = await ServiceRequest.findById(req.params.id).populate(populate);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.json(request);
}

// UPDATE - PUT /requests/:id
async function updateRequest(req, res) {
  const request = await ServiceRequest.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate(populate);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.json(request);
}

// DELETE - DELETE /requests/:id
async function deleteRequest(req, res) {
  const request = await ServiceRequest.findByIdAndDelete(req.params.id);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  res.json({ message: `Request ${request.requestId} deleted` });
}

// AGGREGATION - GET /requests/stats/unresolved
// Number of unresolved requests in each category
async function unresolvedByCategory(req, res) {
  const result = await ServiceRequest.aggregate([
    { $match: { status: { $nin: ['Resolved', 'Closed'] } } },
    { $group: { _id: '$category', unresolved: { $sum: 1 } } },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
    { $unwind: '$category' },
    { $project: { _id: 0, category: '$category.name', unresolved: 1 } },
    { $sort: { unresolved: -1 } },
  ]);
  res.json(result);
}

module.exports = {
  createRequest,
  getRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
  unresolvedByCategory,
};
