# RFID Attendance API

The API handles receiving RFID attendance events from ESP32 edge devices, provides administration endpoints, and manages attendance, shifts, leaves, and device health in PostgreSQL.

## Features Supported
- Device authentication via individual API Keys (`X-API-KEY` header).
- Offline queue compatibility with unique `event_id` and duplicate scan rejection (HTTP 409).
- Rate limiting (global 60 requests per minute per IP address via `ThrottlerGuard`).
- Audit and API request logging.
- JWT-based authentication with role-based access control (ADMIN, HR, SUPERVISOR, EMPLOYEE).
- Secure HTTP-only cookies in production (`SameSite=Lax`, `Secure=true` when `NODE_ENV=production`).
- Automated initial administrator bootstrap on fresh deployment.
- Admin-controlled device registration and key issuance.
- Docker Compose ecosystem with PostgreSQL and pgAdmin.

---

## Fresh Installation & Deployment Sequence

Follow this exact sequence for a fresh production deployment:

### 1. Configure Required Environment Variables
Copy `.env.example` to `.env` and set secure production values:

```bash
cp .env.example .env
```

Ensure the following variables are configured in `.env`:
- **PostgreSQL Database:**
  - `POSTGRES_USER`: PostgreSQL username
  - `POSTGRES_PASSWORD`: Strong password for PostgreSQL
  - `POSTGRES_DB`: Database name (e.g., `attendance_db`)
  - `DATABASE_URL`: Connection string (for container, Docker Compose automatically sets this; for host tools, use `postgresql://<user>:<password>@localhost:5433/<db>?schema=public`)
- **pgAdmin (Optional management UI):**
  - `PGADMIN_EMAIL`: pgAdmin login email
  - `PGADMIN_PASSWORD`: Strong password for pgAdmin
- **Application Environment:**
  - `PORT=3001`: API port
  - `JWT_SECRET`: Cryptographically strong random secret used to sign JWT tokens
- **Initial Administrator Bootstrap:**
  - `DEFAULT_ADMIN_EMAIL`: Initial administrator email address
  - `DEFAULT_ADMIN_PASSWORD`: Strong initial password for the administrator
  - `DEFAULT_ADMIN_NAME`: Initial administrator username (defaults to `admin` if omitted)

> [!IMPORTANT]
> Never commit actual passwords, API keys, or JWT secrets to source control.

### 2. Startup
Launch the ecosystem using Docker Compose:

```bash
docker compose up -d --build
```

**What occurs during startup:**
- The PostgreSQL service starts on internal port `5432` (exposed to host on port `5433`).
- pgAdmin starts on port `5050`.
- The API container runs with `NODE_ENV=production` explicitly configured in `docker-compose.yml` (independent of any host `.env` settings).
- The API container waits for PostgreSQL, runs `npx prisma migrate deploy` to apply pending database schema migrations, and launches the NestJS application (`npm run start:prod`).
- **Seeds do NOT run automatically** in production to prevent inserting dummy or test records.

### 3. Administrator Bootstrap
On application startup, `BootstrapService` executes:
- Checks if an administrator user already exists in the database.
- If no administrator exists and `DEFAULT_ADMIN_EMAIL` + `DEFAULT_ADMIN_PASSWORD` are present, it creates the initial administrator with role `ADMIN` and securely bcrypt-hashes the password.
- If an administrator already exists, creation is safely skipped (idempotent; container restarts will not duplicate or overwrite the administrator).
- If `DEFAULT_ADMIN_EMAIL` or `DEFAULT_ADMIN_PASSWORD` is unset, administrator creation is skipped with a warning log.

### 4. Administrator Login
Log in to obtain your session token via `POST /api/v1/auth/login`:

```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "username": "<DEFAULT_ADMIN_NAME>",
    "password": "<DEFAULT_ADMIN_PASSWORD>"
  }'
```

**Cookie Security:**
When `NODE_ENV=production`, the API issues the `jwt` cookie with:
- `HttpOnly: true` (inaccessible to JavaScript)
- `SameSite: 'lax'` (CSRF protection)
- `Secure: true` (only transmitted over HTTPS in production)

### 5. Device Registration & Provisioning
In production, edge devices are **NOT** seeded automatically with default or guessable keys. Devices must be registered by an authenticated administrator:

1. Send an authenticated `POST /api/v1/devices` request (with Admin JWT in Bearer header or cookie):
   ```bash
   curl -X POST http://localhost:3001/api/v1/devices \
     -b cookies.txt \
     -H "Content-Type: application/json" \
     -d '{
       "deviceName": "MAIN_GATE",
       "location": "University Main Entrance"
     }'
   ```
2. The response returns the registered device details along with its unique API key:
   ```json
   {
     "id": "e8d35f29-...",
     "deviceName": "MAIN_GATE",
     "location": "University Main Entrance",
     "apiKey": "dev_a1b2c3d4...",
     "status": "ACTIVE",
     "createdAt": "2026-09-07T..."
   }
   ```
   > [!NOTE]
   > For security hygiene, `apiKey` is returned **only once** upon device creation so it can be flashed onto the physical ESP32 device. Subsequent device queries (`GET /api/v1/devices`, `GET /api/v1/devices/:id`) never expose the raw API key.
3. Configure the ESP32 edge device with the generated API key. The device passes this key in the `X-API-KEY` HTTP header for heartbeats (`POST /api/v1/devices/heartbeat`) and attendance scans (`POST /api/v1/attendance`).

---

## Local Development (Optional Seed Data)

For local development or testing with sample mock data:

```bash
# Run migrations locally
npx prisma migrate deploy

# Run the development seed script
npm run seed

# Run the development server with hot-reload (reads local .env with NODE_ENV=development)
npm run start:dev
```

This populates sample employees and demo devices for local testing only. **Do not run seeds in production.**
