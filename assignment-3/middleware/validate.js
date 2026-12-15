const { STATUSES, PRIORITIES } = require('../models/ServiceRequest');

// Removes HTML tags from all text fields of the body (basic XSS protection)
function sanitizeBody(req, res, next) {
  for (const key in req.body) {
    if (typeof req.body[key] === 'string') {
      req.body[key] = req.body[key].replace(/<[^>]*>/g, '').trim();
    }
  }
  next();
}

// Small helper: send 400 if there are any errors
function check(errors, res, next) {
  if (errors.length) return res.status(400).json({ message: 'Validation failed', errors });
  next();
}

const emailRegex = /^\S+@\S+\.\S+$/;

function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  const errors = [];
  if (!name || name.length < 3) errors.push('Name must be at least 3 characters');
  if (!email || !emailRegex.test(email)) errors.push('A valid email is required');
  if (!password || password.length < 6) errors.push('Password must be at least 6 characters');
  check(errors, res, next);
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  const errors = [];
  if (!email) errors.push('Email is required');
  if (!password) errors.push('Password is required');
  check(errors, res, next);
}

function validateCreateRequest(req, res, next) {
  const { title, description, category, priority } = req.body;
  const errors = [];
  if (!title || title.length < 5) errors.push('Title must be at least 5 characters');
  if (!description || description.length < 10) errors.push('Description must be at least 10 characters');
  if (!category) errors.push('Category is required');
  if (priority && !PRIORITIES.includes(priority)) errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}`);
  check(errors, res, next);
}

function validateUpdateRequest(req, res, next) {
  const { status, priority } = req.body;
  const errors = [];
  if (status && !STATUSES.includes(status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}`);
  if (priority && !PRIORITIES.includes(priority)) errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}`);
  check(errors, res, next);
}

module.exports = {
  sanitizeBody,
  validateRegister,
  validateLogin,
  validateCreateRequest,
  validateUpdateRequest,
};
