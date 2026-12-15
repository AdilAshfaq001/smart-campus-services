// Generates the Postman collection + environment for the Smart Campus REST API
const fs = require('fs');
const out = process.argv[2];

const json = { key: 'Content-Type', value: 'application/json' };
const bearer = (v) => ({ key: 'Authorization', value: `Bearer {{${v}}}` });

function req(name, method, path, { token, body, tests = [], pre } = {}) {
  const header = [];
  if (body) header.push(json);
  if (token) header.push(bearer(token));
  const event = [{ listen: 'test', script: { type: 'text/javascript', exec: tests } }];
  if (pre) event.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } });
  const segs = path.split('?')[0].split('/').filter(Boolean);
  const query = path.includes('?') ? path.split('?')[1].split('&').map((q) => ({ key: q.split('=')[0], value: q.split('=')[1] })) : undefined;
  return {
    name,
    event,
    request: {
      method,
      header,
      body: body ? { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } } : undefined,
      url: { raw: '{{baseUrl}}' + path, host: ['{{baseUrl}}'], path: segs, query },
    },
  };
}
const status = (code) => `pm.test('Status code is ${code}', () => pm.response.to.have.status(${code}));`;

const collection = {
  info: {
    name: 'Smart Campus REST API (Assignment 3)',
    description: 'Smart Campus Service Management System - REST API with JWT authentication.\n\nRun "Auth" first: the login requests save the tokens into the environment automatically. Then run the folders in order (or run the whole collection with the Collection Runner).',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  item: [
    {
      name: '1. Auth',
      item: [
        req('Login as Admin', 'POST', '/auth/login', {
          body: { email: '{{adminEmail}}', password: '{{adminPassword}}' },
          tests: [status(200),
            "const body = pm.response.json();",
            "pm.test('Returns a JWT token', () => pm.expect(body.token).to.be.a('string'));",
            "pm.test('Role is admin', () => pm.expect(body.user.role).to.eql('admin'));",
            "pm.environment.set('adminToken', body.token);"],
        }),
        req('Login as Student', 'POST', '/auth/login', {
          body: { email: '{{studentEmail}}', password: '{{studentPassword}}' },
          tests: [status(200),
            "const body = pm.response.json();",
            "pm.test('Role is student', () => pm.expect(body.user.role).to.eql('student'));",
            "pm.environment.set('studentToken', body.token);"],
        }),
        req('Login with wrong password (401)', 'POST', '/auth/login', {
          body: { email: '{{studentEmail}}', password: 'wrong-password' },
          tests: [status(401), "pm.test('Error message returned', () => pm.expect(pm.response.json().message).to.include('Incorrect'));"],
        }),
        req('Register new Student', 'POST', '/auth/register', {
          body: { name: 'New Student', email: '{{newEmail}}', password: 'secret123' },
          pre: ["pm.environment.set('newEmail', 'student' + Date.now() + '@campus.edu');"],
          tests: [status(201), "pm.test('New users are always students', () => pm.expect(pm.response.json().user.role).to.eql('student'));"],
        }),
        req('Register with invalid data (400)', 'POST', '/auth/register', {
          body: { name: 'A', email: 'not-an-email', password: '123' },
          tests: [status(400), "pm.test('Lists 3 validation errors', () => pm.expect(pm.response.json().errors).to.have.length(3));"],
        }),
        req('Get current user (me)', 'GET', '/auth/me', {
          token: 'studentToken',
          tests: [status(200), "pm.test('Email matches', () => pm.expect(pm.response.json().email).to.eql(pm.environment.get('studentEmail')));"],
        }),
      ],
    },
    {
      name: '2. Categories',
      item: [
        req('Get all categories', 'GET', '/categories', {
          token: 'studentToken',
          tests: [status(200),
            "const cats = pm.response.json();",
            "pm.test('Has categories', () => pm.expect(cats.length).to.be.above(0));",
            "pm.environment.set('categoryId', cats[0]._id);"],
        }),
      ],
    },
    {
      name: '3. Student requests',
      item: [
        req('Create request (student)', 'POST', '/requests', {
          token: 'studentToken',
          body: { title: 'Wi-Fi down in Library', description: 'No internet on the first floor of the library since morning.', category: '{{categoryId}}', priority: 'High', location: 'Main Library' },
          tests: [status(201),
            "const r = pm.response.json();",
            "pm.test('Status starts as Submitted', () => pm.expect(r.status).to.eql('Submitted'));",
            "pm.test('Has REQ id', () => pm.expect(r.requestId).to.match(/^REQ-\\d+$/));",
            "pm.environment.set('requestId', r._id);"],
        }),
        req('Create request with invalid data (400)', 'POST', '/requests', {
          token: 'studentToken',
          body: { title: 'Hi', description: 'short', priority: 'Extreme' },
          tests: [status(400), "pm.test('Validation errors returned', () => pm.expect(pm.response.json().errors.length).to.be.above(1));"],
        }),
        req('Get my requests (student)', 'GET', '/requests', {
          token: 'studentToken',
          tests: [status(200), "pm.test('Only own requests', () => pm.response.json().forEach(r => pm.expect(r.requester.email).to.eql(pm.environment.get('studentEmail'))));"],
        }),
        req('Get one request (student)', 'GET', '/requests/{{requestId}}', {
          token: 'studentToken',
          tests: [status(200), "pm.test('Has history timeline', () => pm.expect(pm.response.json().history).to.have.length(1));"],
        }),
        req('Student cannot update (403)', 'PUT', '/requests/{{requestId}}', {
          token: 'studentToken', body: { status: 'Assigned' },
          tests: [status(403)],
        }),
        req('No token (401)', 'GET', '/requests', { tests: [status(401)] }),
      ],
    },
    {
      name: '4. Admin requests',
      item: [
        req('Get all requests (admin)', 'GET', '/requests', {
          token: 'adminToken',
          tests: [status(200), "pm.test('Admin sees many requests', () => pm.expect(pm.response.json().length).to.be.above(5));"],
        }),
        req('Filter by status', 'GET', '/requests?status=Submitted', {
          token: 'adminToken',
          tests: [status(200), "pm.test('All are Submitted', () => pm.response.json().forEach(r => pm.expect(r.status).to.eql('Submitted')));"],
        }),
        req('Filter by category', 'GET', '/requests?category={{categoryId}}', {
          token: 'adminToken',
          tests: [status(200), "pm.test('All in category', () => pm.response.json().forEach(r => pm.expect(r.category._id).to.eql(pm.environment.get('categoryId'))));"],
        }),
        req('Get administrators (for assigning)', 'GET', '/users?role=admin', {
          token: 'adminToken',
          tests: [status(200), "pm.environment.set('assigneeId', pm.response.json()[0]._id);"],
        }),
        req('Assign request', 'PUT', '/requests/{{requestId}}', {
          token: 'adminToken', body: { assignedTo: '{{assigneeId}}', note: 'Assigned to IT team' },
          tests: [status(200), "pm.test('Status moved to Assigned', () => pm.expect(pm.response.json().status).to.eql('Assigned'));"],
        }),
        req('Invalid status transition (400)', 'PUT', '/requests/{{requestId}}', {
          token: 'adminToken', body: { status: 'Closed' },
          tests: [status(400), "pm.test('Tells the allowed next status', () => pm.expect(pm.response.json().allowedNext).to.eql('In Progress'));"],
        }),
        req('Update status: In Progress', 'PUT', '/requests/{{requestId}}', {
          token: 'adminToken', body: { status: 'In Progress', note: 'Technician on the way' },
          tests: [status(200), "pm.test('Status is In Progress', () => pm.expect(pm.response.json().status).to.eql('In Progress'));"],
        }),
        req('Update status: Resolved', 'PUT', '/requests/{{requestId}}', {
          token: 'adminToken', body: { status: 'Resolved', note: 'Router restarted' },
          tests: [status(200), "pm.test('Status is Resolved', () => pm.expect(pm.response.json().status).to.eql('Resolved'));"],
        }),
        req('Update status: Closed', 'PUT', '/requests/{{requestId}}', {
          token: 'adminToken', body: { status: 'Closed' },
          tests: [status(200),
            "const r = pm.response.json();",
            "pm.test('Status is Closed', () => pm.expect(r.status).to.eql('Closed'));",
            "pm.test('History has 5 steps', () => pm.expect(r.history).to.have.length(5));"],
        }),
        req('Get statistics (admin)', 'GET', '/stats', {
          token: 'adminToken',
          tests: [status(200),
            "const s = pm.response.json();",
            "pm.test('Has totals and groups', () => { pm.expect(s.total).to.be.above(0); pm.expect(s.byCategory).to.be.an('array'); pm.expect(s.byStatus).to.be.an('array'); });"],
        }),
        req('Student cannot see stats (403)', 'GET', '/stats', { token: 'studentToken', tests: [status(403)] }),
        req('Invalid ID format (400)', 'GET', '/requests/123', { token: 'adminToken', tests: [status(400)] }),
        req('Delete request (admin)', 'DELETE', '/requests/{{requestId}}', {
          token: 'adminToken', tests: [status(200)],
        }),
        req('Get deleted request (404)', 'GET', '/requests/{{requestId}}', { token: 'adminToken', tests: [status(404)] }),
      ],
    },
  ],
};

const env = {
  name: 'Smart Campus - Local',
  values: [
    ['baseUrl', 'http://localhost:5000/api'],
    ['adminEmail', 'admin@campus.edu'],
    ['adminPassword', 'admin123'],
    ['studentEmail', 'ali@campus.edu'],
    ['studentPassword', 'student123'],
    ['adminToken', ''], ['studentToken', ''], ['categoryId', ''], ['requestId', ''], ['assigneeId', ''], ['newEmail', ''],
  ].map(([key, value]) => ({ key, value, enabled: true })),
  _postman_variable_scope: 'environment',
};

fs.writeFileSync(out + '/Smart-Campus-API.postman_collection.json', JSON.stringify(collection, null, 2));
fs.writeFileSync(out + '/Smart-Campus-Local.postman_environment.json', JSON.stringify(env, null, 2));
console.log('written');
