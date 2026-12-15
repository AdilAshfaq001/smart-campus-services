const express = require('express');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/users?role=admin - used by admins to pick who to assign a request to
router.get('/', protect, authorize('admin'), async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : {};
  res.json(await User.find(filter).select('name email role').sort({ name: 1 }));
});

module.exports = router;
