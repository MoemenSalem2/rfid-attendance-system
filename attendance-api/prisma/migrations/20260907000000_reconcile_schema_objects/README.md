# Migration: 20260907000000_reconcile_schema_objects

## Purpose
This migration reconciles the database schema history with `prisma/schema.prisma`. Prior migrations lacked several schema objects that were defined in the Prisma schema and required by the application runtime. Without this migration, clean database deployments (e.g. via `docker compose up -d` running `npx prisma migrate deploy`) failed with missing table, column, and enum errors.

## Objects Added & Modified
1. **Enums**:
   - `ShiftType`: `FIXED`, `FLEXIBLE`, `SPLIT`, `ROTATING`
   - `DeviceCommandType`: `PING`, `RESTART`, `GET_LOGS`, `GET_CONFIG`, `TEST_RFID`
   - `DeviceCommandStatus`: `PENDING`, `SENT`, `COMPLETED`, `FAILED`
   - `AttendanceStatus`: Added `ABSENT` value
   - `LeaveRequestType`: Added `REMOTE_WORK`, `MATERNITY_PATERNITY`, `UNPAID_LEAVE` values
2. **Tables**:
   - `shifts`: Full shift configuration table with hours, grace periods, thresholds, and auto-checkout rules
   - `holidays`: University holiday calendar table with unique date constraint
   - `device_commands`: Remote device diagnostics and command queue table
3. **Columns & Foreign Keys**:
   - `employees.shift_id`: Foreign key reference to `shifts(id)` (`ON DELETE SET NULL`)
   - `attendance_records`: Added `is_early_departure` (boolean), `overtime_minutes` (integer), `undertime_minutes` (integer)
   - `devices`: Added telemetry columns `cpu_load` (float), `network_status` (varchar), `temperature` (float)
   - `device_commands.device_id`: Foreign key reference to `devices(id)`
