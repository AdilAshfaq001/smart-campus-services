const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Create a signed JWT for the user
function createToken(user) {
  return jwt.sign(
    { id: user._id, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
}

// What we send back to the client (no password)
function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/register  - new users are always students
async function register(req, res) {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, password, role: 'student' });
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(password))) {
    return res.status(401).json({ message: 'Incorrect email or password' });
  }
  res.json({ token: createToken(user), user: publicUser(user) });
}

// GET /api/auth/me  - who is logged in
async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json(publicUser(user));
}

module.exports = { register, login, me };
