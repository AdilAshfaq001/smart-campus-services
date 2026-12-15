// Fills the database with sample users, categories and requests
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const ServiceRequest = require('./models/ServiceRequest');

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany(), Category.deleteMany(), ServiceRequest.deleteMany()]);

  const categories = await Category.insertMany([
    { name: 'IT Support', description: 'Wi-Fi, accounts, lab computers' },
    { name: 'Maintenance', description: 'Electricity, plumbing, furniture' },
    { name: 'Library', description: 'Books, cards, study rooms' },
    { name: 'Transport', description: 'Buses, routes, passes' },
  ]);
  const [it, maint, lib, trans] = categories;

  const users = await User.insertMany([
    { name: 'Ali Khan', email: 'ali@campus.edu', type: 'Student' },
    { name: 'Sara Ahmed', email: 'sara@campus.edu', type: 'Student' },
    { name: 'Dr. Usman', email: 'usman@campus.edu', type: 'Staff' },
  ]);
  const [ali, sara, usman] = users;

  const samples = [
    [ali, it, 'Wi-Fi not working in Block C', 'High', 'Submitted'],
    [sara, maint, 'Broken chair in Room 12', 'Low', 'In Progress'],
    [usman, lib, 'Library card not activated', 'Medium', 'Resolved'],
    [ali, trans, 'Bus route 4 always late', 'Medium', 'Assigned'],
    [sara, it, 'Cannot log in to LMS', 'Urgent', 'Submitted'],
    [usman, maint, 'Projector flickering in Lab 2', 'High', 'Closed'],
  ];
  // create one by one so each gets the next REQ-xxx id
  for (const [user, cat, title, priority, status] of samples) {
    await ServiceRequest.create({
      requester: user._id, category: cat._id, title,
      description: title + ' - please look into it.', priority, status,
    });
  }

  console.log('Seeded: 3 users, 4 categories, 6 requests');
  await mongoose.disconnect();
}

seed();
