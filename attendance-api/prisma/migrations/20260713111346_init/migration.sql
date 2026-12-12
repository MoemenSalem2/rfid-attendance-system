-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('ACTIVE', 'DISABLED', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "AttendanceEventStatus" AS ENUM ('ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('ON_TIME', 'LATE');

-- CreateEnum
CREATE TYPE "RejectedReason" AS ENUM ('UNKNOWN_RFID', 'EMPLOYEE_DISABLED', 'INVALID_DEVICE', 'DUPLICATE_SCAN', 'INVALID_TIMESTAMP');

-- CreateEnum
CREATE TYPE "ScanType" AS ENUM ('CHECK_IN', 'CHECK_OUT');

-- CreateEnum
CREATE TYPE "AttendanceSource" AS ENUM ('RFID', 'MANUAL');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'HR', 'SUPERVISOR');

-- CreateTable
CREATE TABLE "devices" (
    "id" UUID NOT NULL,
    "device_name" VARCHAR(100),
    "api_key" VARCHAR(255) NOT NULL,
    "location" VARCHAR(255),
    "status" "DeviceStatus" NOT NULL DEFAULT 'ACTIVE',
    "last_seen" TIMESTAMP(3),
    "firmware_version" VARCHAR(50),
    "free_heap" INTEGER,
    "queue_size" INTEGER,
    "uptime" INTEGER,
    "ip_address" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_events" (
    "id" UUID NOT NULL,
    "event_id" VARCHAR(100) NOT NULL,
    "device_id" UUID NOT NULL,
    "employee_id" UUID,
    "rfid_uid" VARCHAR(100) NOT NULL,
    "status" "AttendanceEventStatus" NOT NULL DEFAULT 'ACCEPTED',
    "scan_type" "ScanType",
    "source" "AttendanceSource" NOT NULL DEFAULT 'RFID',
    "employee_number" VARCHAR(50),
    "employee_name" VARCHAR(200),
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rejected_attendance_events" (
    "id" UUID NOT NULL,
    "device_id" UUID,
    "employee_id" UUID,
    "rfid_uid" VARCHAR(100) NOT NULL,
    "reason" "RejectedReason" NOT NULL,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rejected_attendance_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attendance_records" (
    "id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "attendance_date" DATE NOT NULL,
    "check_in" TIMESTAMP(3),
    "check_out" TIMESTAMP(3),
    "worked_minutes" INTEGER NOT NULL DEFAULT 0,
    "status" "AttendanceStatus",
    "source" "AttendanceSource" NOT NULL DEFAULT 'RFID',
    "reason" TEXT,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "manual_attendance_logs" (
    "id" UUID NOT NULL,
    "attendance_record_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "reason" TEXT,
    "old_value" JSONB,
    "new_value" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "manual_attendance_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" UUID NOT NULL,
    "employee_number" VARCHAR(50) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255),
    "department" VARCHAR(100),
    "rfid_uid" VARCHAR(100),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_request_logs" (
    "id" UUID NOT NULL,
    "endpoint" VARCHAR(255) NOT NULL,
    "method" VARCHAR(10) NOT NULL,
    "client_ip" VARCHAR(100),
    "device_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_request_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "username" VARCHAR(100) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "username" VARCHAR(100),
    "action" VARCHAR(50) NOT NULL,
    "ip_address" VARCHAR(100),
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "key" VARCHAR(100) NOT NULL,
    "value" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "devices_api_key_key" ON "devices"("api_key");

-- CreateIndex
CREATE INDEX "devices_api_key_idx" ON "devices"("api_key");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_events_event_id_key" ON "attendance_events"("event_id");

-- CreateIndex
CREATE INDEX "attendance_events_event_timestamp_idx" ON "attendance_events"("event_timestamp");

-- CreateIndex
CREATE INDEX "attendance_events_rfid_uid_idx" ON "attendance_events"("rfid_uid");

-- CreateIndex
CREATE INDEX "attendance_events_device_id_idx" ON "attendance_events"("device_id");

-- CreateIndex
CREATE INDEX "attendance_events_employee_id_idx" ON "attendance_events"("employee_id");

-- CreateIndex
CREATE INDEX "attendance_events_rfid_uid_event_timestamp_idx" ON "attendance_events"("rfid_uid", "event_timestamp");

-- CreateIndex
CREATE INDEX "rejected_attendance_events_rfid_uid_idx" ON "rejected_attendance_events"("rfid_uid");

-- CreateIndex
CREATE INDEX "rejected_attendance_events_reason_idx" ON "rejected_attendance_events"("reason");

-- CreateIndex
CREATE INDEX "rejected_attendance_events_event_timestamp_idx" ON "rejected_attendance_events"("event_timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "attendance_records_employee_id_attendance_date_key" ON "attendance_records"("employee_id", "attendance_date");

-- CreateIndex
CREATE INDEX "manual_attendance_logs_attendance_record_id_idx" ON "manual_attendance_logs"("attendance_record_id");

-- CreateIndex
CREATE INDEX "manual_attendance_logs_employee_id_idx" ON "manual_attendance_logs"("employee_id");

-- CreateIndex
CREATE INDEX "manual_attendance_logs_created_by_user_id_idx" ON "manual_attendance_logs"("created_by_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_employee_number_key" ON "employees"("employee_number");

-- CreateIndex
CREATE UNIQUE INDEX "employees_rfid_uid_key" ON "employees"("rfid_uid");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "auth_logs_user_id_idx" ON "auth_logs"("user_id");

-- CreateIndex
CREATE INDEX "auth_logs_username_idx" ON "auth_logs"("username");

-- CreateIndex
CREATE INDEX "auth_logs_timestamp_idx" ON "auth_logs"("timestamp");

-- AddForeignKey
ALTER TABLE "attendance_events" ADD CONSTRAINT "attendance_events_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_events" ADD CONSTRAINT "attendance_events_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_attendance_logs" ADD CONSTRAINT "manual_attendance_logs_attendance_record_id_fkey" FOREIGN KEY ("attendance_record_id") REFERENCES "attendance_records"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_attendance_logs" ADD CONSTRAINT "manual_attendance_logs_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "manual_attendance_logs" ADD CONSTRAINT "manual_attendance_logs_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_request_logs" ADD CONSTRAINT "api_request_logs_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_logs" ADD CONSTRAINT "auth_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
