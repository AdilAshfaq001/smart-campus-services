const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const { sanitizeBody } = require('./middleware/validate');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// ---- Security middleware ----
app.use(helmet());                                    // secure HTTP headers
app.use(cors({ origin: process.env.CLIENT_URL }));    // only our Angular client may call the API
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 })); // basic DDoS / abuse protection
app.use(express.json({ limit: '10kb' }));             // parse JSON, reject huge bodies
app.use(sanitizeBody);                                // strip HTML tags (XSS)

// ---- REST resources ----
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/requests', require('./routes/requestRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/stats', require('./routes/statsRoutes'));

app.get('/api', (req, res) => res.json({ message: 'Smart Campus REST API (Assignment 3)' }));

// ---- Errors ----
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`REST API running on http://localhost:${PORT}/api`));
});
