// Resets the database with demo users, categories and requests
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const ServiceRequest = require('./models/ServiceRequest');
const { STATUSES } = ServiceRequest;

const DAY = 24 * 60 * 60 * 1000;

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany(), Category.deleteMany(), ServiceRequest.deleteMany()]);

  const cats = await Category.insertMany([
    { name: 'IT Support', icon: 'computer', description: 'Wi-Fi, accounts, LMS, lab computers' },
    { name: 'Maintenance', icon: 'build', description: 'Electricity, plumbing, furniture, AC' },
    { name: 'Library', icon: 'local_library', description: 'Books, library cards, study rooms' },
    { name: 'Transport', icon: 'directions_bus', description: 'Buses, routes, transport passes' },
    { name: 'Classroom Equipment', icon: 'co_present', description: 'Projectors, speakers, smart boards' },
    { name: 'Lost & Found', icon: 'travel_explore', description: 'Lost or found items on campus' },
    { name: 'Facility Services', icon: 'apartment', description: 'Rooms, halls, cleaning, events' },
    { name: 'Other', icon: 'more_horiz', description: 'Anything that does not fit above' },
  ]);
  const cat = Object.fromEntries(cats.map((c) => [c.name, c._id]));

  // User.create (not insertMany) so the password hashing hook runs
  const admin = await User.create({ name: 'Ayesha Malik', email: 'admin@campus.edu', password: 'admin123', role: 'admin' });
  const tech = await User.create({ name: 'Bilal Hussain', email: 'bilal@campus.edu', password: 'admin123', role: 'admin' });
  const ali = await User.create({ name: 'Ali Raza', email: 'ali@campus.edu', password: 'student123', role: 'student' });
  const sara = await User.create({ name: 'Sara Ahmed', email: 'sara@campus.edu', password: 'student123', role: 'student' });
  const hamza = await User.create({ name: 'Hamza Tariq', email: 'hamza@campus.edu', password: 'student123', role: 'student' });

  // [student, category, title, description, location, priority, final status, days ago, assignee]
  const samples = [
    [ali, 'IT Support', 'Wi-Fi not working in Block C', 'The campus Wi-Fi keeps disconnecting on the second floor of Block C since Monday.', 'Block C, Floor 2', 'High', 'In Progress', 9, tech],
    [ali, 'Maintenance', 'Air conditioner leaking in Room C-204', 'Water is dripping from the AC unit onto the desks during lectures.', 'Room C-204', 'Medium', 'Assigned', 6, admin],
    [ali, 'Library', 'Library card not activated', 'My new library card shows as inactive at the self-checkout machine.', 'Main Library', 'Low', 'Closed', 18, admin],
    [ali, 'Transport', 'Bus route 4 is always late', 'The 8:00 AM bus on route 4 has been 20+ minutes late all week.', 'Route 4 pickup', 'Medium', 'Submitted', 1, null],
    [sara, 'Classroom Equipment', 'Projector flickering in Lab 2', 'The projector flickers and turns off after 10 minutes of use.', 'Computer Lab 2', 'High', 'Resolved', 12, tech],
    [sara, 'IT Support', 'Cannot log in to LMS', 'LMS says my account is locked, I need it to submit an assignment.', 'Online', 'Urgent', 'Assigned', 2, tech],
    [sara, 'Lost & Found', 'Lost black backpack near cafeteria', 'Black backpack with a laptop inside, lost around 1 PM near the cafeteria.', 'Cafeteria', 'High', 'Submitted', 0, null],
    [sara, 'Facility Services', 'Book seminar hall for society event', 'Need Seminar Hall A on Friday from 2 to 5 PM for the coding society meetup.', 'Seminar Hall A', 'Low', 'Closed', 21, admin],
    [hamza, 'Maintenance', 'Broken chairs in Room B-12', 'Five chairs in the back row are broken and unsafe to sit on.', 'Room B-12', 'Low', 'In Progress', 7, admin],
    [hamza, 'IT Support', 'Lab PC 14 does not boot', 'Computer number 14 in Lab 3 shows a blue screen on start-up.', 'Computer Lab 3', 'Medium', 'Resolved', 10, tech],
    [hamza, 'Transport', 'Request for transport pass renewal', 'My transport pass expired, I need it renewed for this semester.', 'Transport Office', 'Low', 'Submitted', 3, null],
    [hamza, 'Classroom Equipment', 'Speaker not working in Hall 1', 'The microphone and speakers in Lecture Hall 1 produce no sound.', 'Lecture Hall 1', 'Urgent', 'In Progress', 4, tech],
    [ali, 'Facility Services', 'Washroom cleaning needed in Block A', 'Ground floor washrooms in Block A have not been cleaned today.', 'Block A, Ground', 'Medium', 'Resolved', 5, admin],
    [sara, 'Library', 'Request extra study room hours', 'Please keep group study rooms open until 10 PM during exam week.', 'Main Library', 'Low', 'Submitted', 2, null],
  ];

  const notes = {
    Submitted: 'Request submitted',
    Assigned: 'Assigned to the service team',
    'In Progress': 'Work has started',
    Resolved: 'Issue fixed',
    Closed: 'Request closed',
  };

  // Insert oldest first so REQ ids follow the dates
  samples.sort((a, b) => b[7] - a[7]);

  for (const [student, category, title, description, location, priority, status, daysAgo, assignee] of samples) {
    const created = new Date(Date.now() - daysAgo * DAY - 3 * 60 * 60 * 1000);
    const steps = STATUSES.slice(0, STATUSES.indexOf(status) + 1);

    // build the history timeline, a few hours apart
    const history = steps.map((s, i) => ({
      status: s,
      changedBy: i === 0 ? student._id : admin._id,
      note: notes[s],
      date: new Date(created.getTime() + i * 5 * 60 * 60 * 1000),
    }));

    const request = await ServiceRequest.create({
      requester: student._id, category: cat[category], title, description, location,
      priority, status, assignedTo: assignee ? assignee._id : null, history, createdAt: created,
    });
    // set "last updated" to the date of the last history step (timestamps off so Mongoose keeps it)
    await ServiceRequest.updateOne({ _id: request._id }, { updatedAt: history[history.length - 1].date }, { timestamps: false });
  }

  console.log(`Seeded ${cats.length} categories, 5 users, ${samples.length} requests`);
  console.log('Admin:   admin@campus.edu / admin123');
  console.log('Student: ali@campus.edu   / student123');
  await mongoose.disconnect();
}

seed();
