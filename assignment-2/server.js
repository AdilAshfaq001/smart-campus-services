const express = require('express');
const connectDB = require('./config/db');
const logger = require('./middleware/logger');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Middleware
app.use(express.json()); // parse JSON request bodies
app.use(logger);         // log each request

// Routers
app.use('/requests', require('./routes/requestRoutes'));
app.use('/users', require('./routes/userRoutes'));
app.use('/categories', require('./routes/categoryRoutes'));

app.get('/', (req, res) => res.json({ message: 'Smart Campus Service API (Assignment 2)' }));

// Error handling (must be last)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
