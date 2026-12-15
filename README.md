# Smart Campus Services

A service desk for a university campus. Students report problems such as broken Wi-Fi, a leaking AC or a lost bag, and follow each request until it is closed. Administrators assign the requests and move them forward.

The campus itself is the interface: a live 3D model at night, where every building with requests lights up with a beam in the colour of their status.

![Login page with the 3D campus at night](docs/screenshots/login.png)

**Built with** Angular 21, TypeScript, Angular Material, three.js, Node.js, Express 5, MongoDB, Mongoose and JWT.

## Features

**Students**
- Register, log in and see only their own requests
- Submit a request and set its location by clicking a building on the 3D campus
- Follow every step, with the date and a note from the service team

**Administrators**
- See all requests on the campus, and click a building to list what is open there
- Filter by building, category, status or text
- Assign requests, change the priority and move them through the workflow
- Statistics by status, category and priority

**API**
- JWT login with two roles, and role checks on every protected route
- A workflow that only moves one step at a time: `Submitted → Assigned → In Progress → Resolved → Closed`
- CORS, input validation, rate limiting, Helmet headers and hashed passwords

## Screenshots

### Student dashboard
![Student dashboard with open requests on the campus](docs/screenshots/student-dashboard.png)

### New request
![Request form with the building picker and live preview](docs/screenshots/new-request.png)

### Request details
The camera flies to the building the request is about.

![Request details with the status tracker](docs/screenshots/request-details.png)

### Administrator dashboard
![Administrator dashboard with statistics](docs/screenshots/admin-dashboard.png)

### All requests
![All requests with filters](docs/screenshots/all-requests.png)

## How to run

You need:
- [Node.js](https://nodejs.org) 22.12 or newer (built with 24.12)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) running on port 27017, or with Docker: `docker run -d -p 27017:27017 mongo:8`

**1. Get the code**

```bash
git clone https://github.com/AdilAshfaq001/smart-campus-services.git
cd smart-campus-services
```

**2. Start the API** (first terminal)

```bash
cd assignment-3
npm install
cp .env.example .env
npm run seed
npm start
```

In `.env`, replace `JWT_SECRET` with your own long random text. `npm run seed` fills the database with demo data and deletes what was there before, so run it only the first time or to start again.

**3. Start the web app** (second terminal, from the project folder)

```bash
cd assignment-4
npm install
npm start
```

Open **http://localhost:4200** and log in with a demo account:

| Role | Email | Password |
|---|---|---|
| Student | `ali@campus.edu` | `student123` |
| Administrator | `admin@campus.edu` | `admin123` |

The 3D campus needs a browser with WebGL, such as a current Chrome, Edge or Firefox.

### If something does not work

| Problem | Solution |
|---|---|
| "Cannot reach the server" on the login page | Start the API (step 2) |
| `ECONNREFUSED 127.0.0.1:27017` in the API | Start MongoDB |
| `.env: not found` | Copy `.env.example` to `.env` in `assignment-3` |

## API

The base URL is `http://localhost:5000/api`. These are the main endpoints; all of them are in [API.md](assignment-3/API.md).

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/auth/login` | Everyone | Log in and get a token |
| GET | `/requests` | Student, admin | Own requests, or all for an admin |
| POST | `/requests` | Student | Create a request |
| PUT | `/requests/:id` | Admin | Assign, change status or priority |
| DELETE | `/requests/:id` | Admin | Delete a request |
| GET | `/stats` | Admin | Statistics |

### Test the API

Import both JSON files from `postman/` into Postman and run the collection, or use the terminal while the API is running:

```bash
cd postman
npm install
npm test
```

The collection has 27 requests and 50 checks.

## Project structure

| Folder | Content |
|---|---|
| `assignment-4/` | Web client (Angular). The 3D campus is in `src/app/shared/campus-map/` |
| `assignment-3/` | REST API (Express, MongoDB, JWT) |
| `assignment-2/` | The earlier version of the server, without login. The app does not need it |
| `postman/` | API tests |

The folder names come from the course in which the project was built, step by step.

## Author

Adil Ashfaq, [@AdilAshfaq001](https://github.com/AdilAshfaq001)
