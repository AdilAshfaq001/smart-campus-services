const express = require('express');
const Category = require('../models/Category');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories - any logged in user
router.get('/', protect, async (req, res) => {
  res.json(await Category.find().sort({ name: 1 }));
});

module.exports = router;
