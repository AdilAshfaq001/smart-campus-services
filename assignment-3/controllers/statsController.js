const ServiceRequest = require('../models/ServiceRequest');

// GET /api/stats  (admin) - numbers for the admin dashboard, using aggregation
async function getStats(req, res) {
  const total = await ServiceRequest.countDocuments();

  const byStatus = await ServiceRequest.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);

  const byPriority = await ServiceRequest.aggregate([
    { $group: { _id: '$priority', count: { $sum: 1 } } },
    { $project: { _id: 0, priority: '$_id', count: 1 } },
  ]);

  // total and unresolved requests in each category
  const byCategory = await ServiceRequest.aggregate([
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        unresolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 0, 1] } },
      },
    },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
    { $unwind: '$category' },
    { $project: { _id: 0, category: '$category.name', icon: '$category.icon', total: 1, unresolved: 1 } },
    { $sort: { total: -1 } },
  ]);

  res.json({ total, byStatus, byPriority, byCategory });
}

module.exports = { getStats };
