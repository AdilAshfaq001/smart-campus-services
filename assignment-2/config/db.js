// Connects Mongoose to MongoDB using the URI from the .env file
const mongoose = require('mongoose');

async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected:', mongoose.connection.name);
}

module.exports = connectDB;
