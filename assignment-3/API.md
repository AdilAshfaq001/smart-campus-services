# Smart Campus REST API (Assignment 3)

Base URL: `http://localhost:5000/api`

All responses are JSON. Protected routes need the header:

```
Authorization: Bearer <token from /auth/login>
```

## Roles

| Role | Can do |
|---|---|
| `student` | Register, log in, create requests, view **own** requests |
| `admin` (Service Administrator) | View **all** requests, filter, update status, assign, change priority, delete, view statistics |

## Status workflow

```
Submitted → Assigned → In Progress → Resolved → Closed
```

A request can move only **one step forward**. Any other change returns `400` with the allowed next status.
Moving to `Assigned` needs an assignee, and assigning a `Submitted` request moves it to `Assigned` automatically.
Every change is saved in the request's `history` array, which is the timeline the client shows.

## Endpoints

### Auth

| Method | Endpoint | Access | Body | Result |
|---|---|---|---|---|
| POST | `/auth/register` | public | `{ name, email, password }` | `201 { token, user }` (role is always student) |
| POST | `/auth/login` | public | `{ email, password }` | `200 { token, user }`, `401` wrong credentials |
| GET | `/auth/me` | logged in | none | current user |

### Service requests

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/requests` | student / admin | Get requests. Students get only their own. Query filters: `?status=`, `?category=<id>`, `?priority=` |
| GET | `/requests/:id` | student (own) / admin | Get one request with its history |
| POST | `/requests` | student | Create request: `{ title, description, category, priority?, location? }` |
| PUT | `/requests/:id` | admin | Update: `{ status?, assignedTo?, priority?, note? }` |
| DELETE | `/requests/:id` | admin | Delete request |

### Other resources

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/categories` | logged in | List categories |
| GET | `/users?role=admin` | admin | List administrators (to assign requests) |
| GET | `/stats` | admin | Totals by status, by priority and by category (total and unresolved), all from MongoDB aggregation |

## Example

```http
PUT /api/requests/6650f0c2a1b2c3d4e5f6a7b8
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{ "status": "Closed" }
```

```json
400 Bad Request
{ "message": "Invalid status change: Assigned → Closed", "allowedNext": "In Progress" }
```

## Status codes used

| Code | Meaning |
|---|---|
| 200 / 201 | OK / Created |
| 400 | Validation failed, invalid ID, or invalid status transition |
| 401 | Missing, invalid or expired token, or wrong login |
| 403 | Logged in but the role is not allowed |
| 404 | Resource or route not found |
| 409 | Duplicate value (e.g. email already registered) |

## Security

- **JWT authentication.** The `protect` middleware checks the token.
- **Authorization.** `authorize('admin')` and `authorize('student')` restrict routes by role.
- **CORS.** Only the Angular client (`CLIENT_URL`, i.e. http://localhost:4200) is allowed.
- **Input validation.** `middleware/validate.js` checks the body before the controller runs.
- **XSS.** HTML tags are stripped from all text input (`sanitizeBody`), and `helmet` sets secure headers.
- **DDoS / brute force.** Rate limits apply: 1000 requests per 15 min overall, 50 login/register attempts per 15 min.
- **Passwords.** They are hashed with bcrypt and never returned (`select: false`).

## Testing

Import `postman/Smart-Campus-API.postman_collection.json` and `postman/Smart-Campus-Local.postman_environment.json`
into Postman, select the **Smart Campus - Local** environment, and run the collection. 27 requests and 50 tests are included.
