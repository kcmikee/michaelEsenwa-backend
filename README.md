# Team Management Backend API

A Node.js/Express/TypeScript backend API for team management with PostgreSQL database.

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup

Create a PostgreSQL database:

```bash
# Connect to PostgreSQL
psql -U postgres

# Create the database
CREATE DATABASE team_management;

# Exit PostgreSQL
\q
```

### 3. Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=team_management
DB_USER=your_postgres_user
DB_PASSWORD=your_postgres_password

# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# CORS Configuration (optional)
CORS_ORIGIN=http://localhost:3000
```

### 4. Create Database Tables

The database tables are **automatically created** when you start the server. The server calls `initDatabase()` on startup which creates all necessary tables.

However, if you want to create tables separately without starting the server, you can use the migration script:

```bash
npm run migrate
```

### 5. Start the Server

#### Development Mode (with auto-reload)

```bash
npm run dev
```

This will:

- Connect to the database
- Automatically create all database tables (if they don't exist)
- Start the server on the port specified in `.env` (default: 5000)

#### Production Mode

First, build the TypeScript code:

```bash
npm run build
```

Then start the server:

```bash
npm start
```

## Database Tables

The following tables are automatically created:

- **users** - User accounts with email, password, name, phone, and role
- **invitations** - Team invitations sent to users
- **tasks** - Tasks assigned to team members
- **activities** - Activity log for user actions

## API Endpoints

Once the server is running, you can access:

- Health check: `http://localhost:5000/api/health`
- API base: `http://localhost:5000/api`

## Scripts

- `npm run dev` - Start development server with nodemon
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run migrate` - Run database migrations (create tables)
- `npm test` - Run tests
- `npm run lint` - Lint code
- `npm run format` - Format code with Prettier

## Troubleshooting

### Database Connection Issues

1. Ensure PostgreSQL is running:

   ```bash
   # macOS
   brew services start postgresql

   # Linux
   sudo systemctl start postgresql
   ```

2. Verify database credentials in `.env` file

3. Check if the database exists:
   ```bash
   psql -U your_user -l
   ```

### Port Already in Use

If port 5000 is already in use, change the `PORT` value in your `.env` file.

## Development

The server uses:

- **Express** - Web framework
- **TypeScript** - Type-safe JavaScript
- **PostgreSQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing
