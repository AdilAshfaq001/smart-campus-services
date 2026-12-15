const express = require('express');
const User = require('../models/User');

const router = express.Router();

router.get('/', async (req, res) => {
  res.json(await User.find().sort({ name: 1 }));
});

router.post('/', async (req, res) => {
  res.status(201).json(await User.create(req.body));
});

module.exports = router;
