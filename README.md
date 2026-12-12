# RFID Attendance System

End-to-end RFID attendance platform combining an ESP32 edge terminal, a parametric 3D-printable enclosure, a NestJS + Prisma + PostgreSQL REST/WebSocket API, and a Next.js + Electron operations dashboard.

- **Interactive Architecture & Pipeline Walkthrough:** [moemensalem2.github.io/rfid-attendance-system](https://moemensalem2.github.io/rfid-attendance-system/) (source in `docs/`)

## System Architecture

```mermaid
flowchart LR
  Card["RFID Card / Tag (RC522)"] --> ESP32["ESP32 Terminal (esp32_hotspot_test.ino)"]
  ESP32 -->|"POST /api/v1/attendance & /devices/heartbeat (X-API-KEY)"| API["NestJS API :3001 (/api/v1)"]
  API -->|"Prisma ORM"| PG[("PostgreSQL 15 :5433")]
  API -->|"Socket.IO Events"| UI["Next.js / Electron Dashboard :3000"]
```

## Repository Structure

| Component | Path | Stack |
| :--- | :--- | :--- |
| Backend API & Gateway | `attendance-api/` | NestJS 10, TypeScript, Prisma 5, PostgreSQL, Socket.IO, Swagger, Jest |
| Admin Dashboard & Desktop | `admin-dashboard/` | Next.js 16, React 19, TypeScript, Tailwind CSS, Recharts, Electron 31 |
| ESP32 Edge Firmware | `esp32_hotspot_test/` | Arduino C++ (`WiFi.h`, `HTTPClient.h`) |
| 3D-Printable Enclosure | `enclosure.scad`, `enclosure_base.stl`, `enclosure_lid.stl` | Parametric OpenSCAD (ESP32 DevKit V1 + RC522 + TP4056 + LiPo) |
| Windows Local Launcher | `start.bat`, `install-autostart.bat` | Starts PostgreSQL, NestJS API, and Electron dashboard |

## Core Backend Features

- **Device Security:** Per-device `X-API-KEY` provisioning returned once at registration (`POST /api/v1/devices`); read endpoints (`GET /api/v1/devices`, `GET /api/v1/devices/:id`) strip raw keys.
- **Attendance Pipeline:** Offline queue compatibility, duplicate scan rejection (`HTTP 409`), timezone-aware check-in/check-out calculation, and real-time Socket.IO broadcasts (`AttendanceGateway`).
- **Role-Based Access Control:** JWT authentication with `ADMIN`, `HR`, `SUPERVISOR`, and `EMPLOYEE` roles, `ThrottlerGuard` rate limiting, and `BootstrapService` initial admin provisioning.
- **Operations Modules:** Shifts (`FIXED`, `FLEXIBLE`, `SPLIT`, `ROTATING`), leave management, employee directory & bulk import, diagnostics polling for ESP32 terminals, audit logs, and Excel/PDF exports.
- **API Docs:** OpenAPI / Swagger UI served at `/api/docs` when running.

## Quick Start (Docker Compose + Dashboard)

### 1. Start PostgreSQL & NestJS API

```bash
cd attendance-api
cp .env.example .env
# Edit .env and set strong POSTGRES_PASSWORD, PGADMIN_PASSWORD, JWT_SECRET, and DEFAULT_ADMIN_PASSWORD_HASH
# Generate a bcrypt hash for DEFAULT_ADMIN_PASSWORD_HASH:
# npm run auth:hash -- "your-strong-password"
docker compose up -d --build
```

Docker Compose exposes:
- API (`attendance_api`): `http://localhost:3001/api/v1` (Swagger at `/api/docs`)
- PostgreSQL (`attendance_postgres`): host port `5433`
- pgAdmin (`attendance_pgadmin`): `http://localhost:5050`

### 2. Run Admin Dashboard

```bash
cd admin-dashboard
cp .env.example .env
npm ci
npm run dev
```

Open `http://localhost:3000` (or launch the desktop wrapper with `npm run electron:dev`).

### 3. Flash ESP32 Edge Firmware

1. Authenticate as an administrator (`POST /api/v1/auth/login`) and register a device (`POST /api/v1/devices`) to generate an `apiKey`.
2. Open `esp32_hotspot_test/esp32_hotspot_test.ino` and replace `WIFI_SSID`, `WIFI_PASSWORD`, `SERVER_IP`, and `DEVICE_API_KEY` with your network and provisioned device key.
3. Flash to an ESP32 DevKit V1 wired to your RC522 module; the board sends periodic heartbeats to `/api/v1/devices/heartbeat` and RFID scans to `/api/v1/attendance`.

## Verification & Tests

Run the full backend unit suite and both TypeScript builds locally:

```bash
# Backend: Prisma client + NestJS build + 116 Jest unit tests across 8 suites
cd attendance-api
npx prisma generate
npm run build
npm test -- --runInBand

# Frontend & Electron: TypeScript checks + Next.js production build
cd ../admin-dashboard
npx tsc --noEmit
npx tsc -p tsconfig.electron.json --noEmit
npm run build

# Docker validation
docker compose -f ../attendance-api/docker-compose.yml --env-file ../attendance-api/.env.example config -q
```
