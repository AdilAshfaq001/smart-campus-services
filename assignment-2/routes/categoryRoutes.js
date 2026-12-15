const express = require('express');
const Category = require('../models/Category');

const router = express.Router();

router.get('/', async (req, res) => {
  res.json(await Category.find().sort({ name: 1 }));
});

router.post('/', async (req, res) => {
  res.status(201).json(await Category.create(req.body));
});

module.exports = router;
