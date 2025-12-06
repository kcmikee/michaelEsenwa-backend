# Team Management Backend API

Direct Sales Team Management Backend built with Node.js, Express, TypeScript, and PostgreSQL.

## Features

- JWT-based authentication
- Contact invitation system with unique links
- Team hierarchy management
- Task assignment and tracking
- Team statistics and activity feed
- RESTful API design
- Comprehensive error handling
- Input validation

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Testing**: Jest
- **Code Quality**: ESLint + Prettier

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## Setup Instructions

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd michaelEsenwa-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up PostgreSQL database

```bash
# Create database
createdb team_management

# Or using psql
psql -U postgres
CREATE DATABASE team_management;
\q
```

### 4. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=team_management
DB_USER=postgres
DB_PASSWORD=your_password_here

JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRES_IN=7d

CORS_ORIGIN=http://localhost:19006
```

### 5. Initialize database tables

The database tables will be created automatically when you start the server for the first time.

### 6. Run the development server

```bash
npm run dev
```

The server will start on `http://localhost:5000`

## Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm start            # Start production server
npm test             # Run tests
npm run test:watch   # Run tests in watch mode
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
```

## API Endpoints

### Authentication

| Method | Endpoint             | Description       | Auth Required |
| ------ | -------------------- | ----------------- | ------------- |
| POST   | `/api/auth/register` | Register new user | No            |
| POST   | `/api/auth/login`    | Login user        | No            |
| GET    | `/api/auth/me`       | Get current user  | Yes           |

### Invitations

| Method | Endpoint                       | Description         | Auth Required |
| ------ | ------------------------------ | ------------------- | ------------- |
| POST   | `/api/invitations`             | Create invitation   | Yes           |
| GET    | `/api/invitations`             | Get all invitations | Yes           |
| PUT    | `/api/invitations/:id/accept`  | Accept invitation   | Yes           |
| PUT    | `/api/invitations/:id/decline` | Decline invitation  | Yes           |

### Team Management

| Method | Endpoint              | Description         | Auth Required |
| ------ | --------------------- | ------------------- | ------------- |
| GET    | `/api/team/members`   | Get team members    | Yes           |
| GET    | `/api/team/hierarchy` | Get team hierarchy  | Yes           |
| GET    | `/api/team/stats`     | Get team statistics | Yes           |

### Tasks

| Method | Endpoint         | Description              | Auth Required |
| ------ | ---------------- | ------------------------ | ------------- |
| POST   | `/api/tasks`     | Create task              | Yes           |
| GET    | `/api/tasks`     | Get tasks (with filters) | Yes           |
| PUT    | `/api/tasks/:id` | Update task              | Yes           |
| DELETE | `/api/tasks/:id` | Delete task              | Yes           |

## Request/Response Examples

### Register

```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "leader@example.com",
  "password": "SecurePass123!",
  "name": "John Doe",
  "phone": "+1234567890"
}

Response: 201 Created
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "email": "leader@example.com",
      "name": "John Doe",
      "role": "leader"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Create Invitation

```bash
POST /api/invitations
Authorization: Bearer <token>
Content-Type: application/json

{
  "recipientPhone": "+1987654321",
  "recipientName": "Jane Smith",
  "recipientEmail": "jane@example.com"
}

Response: 201 Created
{
  "success": true,
  "data": {
    "id": 1,
    "recipientPhone": "+1987654321",
    "status": "pending",
    "inviteLink": "teamapp://invite/abc-123-def-456"
  }
}
```

### Create Task

```bash
POST /api/tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Complete onboarding documentation",
  "description": "Review and complete all onboarding materials",
  "assignedTo": 2,
  "dueDate": "2025-12-31"
}

Response: 201 Created
{
  "success": true,
  "data": {
    "id": 1,
    "title": "Complete onboarding documentation",
    "assignedBy": 1,
    "assignedTo": 2,
    "status": "pending"
  }
}
```

## Database Schema

### Users Table

- id (SERIAL PRIMARY KEY)
- email (VARCHAR UNIQUE)
- password (VARCHAR - hashed)
- name (VARCHAR)
- phone (VARCHAR)
- role (VARCHAR - 'leader' or 'member')
- invited_by (INTEGER - FK to users)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

### Invitations Table

- id (SERIAL PRIMARY KEY)
- inviter_id (INTEGER - FK to users)
- recipient_phone (VARCHAR)
- recipient_email (VARCHAR)
- recipient_name (VARCHAR)
- status (VARCHAR - 'pending', 'accepted', 'declined')
- invite_link (VARCHAR)
- sent_at (TIMESTAMP)
- responded_at (TIMESTAMP)

### Tasks Table

- id (SERIAL PRIMARY KEY)
- title (VARCHAR)
- description (TEXT)
- assigned_by (INTEGER - FK to users)
- assigned_to (INTEGER - FK to users)
- status (VARCHAR - 'pending', 'in_progress', 'completed')
- due_date (TIMESTAMP)
- completed_at (TIMESTAMP)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

### Activities Table

- id (SERIAL PRIMARY KEY)
- type (VARCHAR)
- user_id (INTEGER - FK to users)
- user_name (VARCHAR)
- description (TEXT)
- timestamp (TIMESTAMP)

## Testing

The project includes comprehensive unit tests covering:

- JWT token generation and verification
- Password hashing and validation
- Invitation link generation and tracking
- Task assignment logic and permissions
- Status transitions and validation
- Filtering and statistics calculations

Run tests:

```bash
npm test

# With coverage
npm test -- --coverage
```

## Error Handling

All API endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description here"
}
```

HTTP Status Codes:

- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error

## Security Features

- Passwords hashed with bcrypt (10 rounds)
- JWT tokens with expiration
- Authentication middleware for protected routes
- Helmet for security headers
- CORS configuration
- SQL injection prevention (parameterized queries)
- Input validation

## Architecture Decisions

### State Management

- Database serves as single source of truth
- No caching layer (can be added with Redis if needed)
- Real-time updates via polling (WebSocket can be added)

### Scalability Considerations

- Indexed database queries for performance
- Recursive CTEs for efficient hierarchy queries
- Pagination ready (can be added to list endpoints)
- Stateless authentication (JWT) enables horizontal scaling

### Team Hierarchy

- Stored using `invited_by` foreign key relationship
- Recursive queries for multi-level hierarchies
- Efficient with PostgreSQL's recursive CTE support

## Project Structure

```
src/
├── config/
│   └── database.ts          # Database configuration
├── controllers/
│   ├── auth.controller.ts   # Authentication logic
│   ├── invitation.controller.ts
│   ├── team.controller.ts
│   └── task.controller.ts
├── middleware/
│   ├── auth.middleware.ts   # JWT verification
│   └── error.middleware.ts  # Error handling
├── routes/
│   └── index.ts             # API routes
├── utils/
│   └── jwt.util.ts          # JWT helpers
├── types.ts                 # TypeScript interfaces
├── app.ts                   # Express app setup
└── server.ts                # Server entry point

tests/
├── auth.test.ts
├── invitation.test.ts
└── task.test.ts
```

## Environment Variables

| Variable       | Description         | Default         |
| -------------- | ------------------- | --------------- |
| PORT           | Server port         | 5000            |
| NODE_ENV       | Environment         | development     |
| DB_HOST        | Database host       | localhost       |
| DB_PORT        | Database port       | 5432            |
| DB_NAME        | Database name       | team_management |
| DB_USER        | Database user       | postgres        |
| DB_PASSWORD    | Database password   | -               |
| JWT_SECRET     | JWT signing secret  | -               |
| JWT_EXPIRES_IN | Token expiration    | 7d              |
| CORS_ORIGIN    | Allowed CORS origin | \*              |

## License

MIT
