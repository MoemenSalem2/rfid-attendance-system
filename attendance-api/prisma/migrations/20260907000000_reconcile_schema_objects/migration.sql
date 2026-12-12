-- CreateEnum
CREATE TYPE "ShiftType" AS ENUM ('FIXED', 'FLEXIBLE', 'SPLIT', 'ROTATING');

-- CreateEnum
CREATE TYPE "DeviceCommandType" AS ENUM ('PING', 'RESTART', 'GET_LOGS', 'GET_CONFIG', 'TEST_RFID');

-- CreateEnum
CREATE TYPE "DeviceCommandStatus" AS ENUM ('PENDING', 'SENT', 'COMPLETED', 'FAILED');

-- AlterEnum
ALTER TYPE "AttendanceStatus" ADD VALUE 'ABSENT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LeaveRequestType" ADD VALUE 'REMOTE_WORK';
ALTER TYPE "LeaveRequestType" ADD VALUE 'MATERNITY_PATERNITY';
ALTER TYPE "LeaveRequestType" ADD VALUE 'UNPAID_LEAVE';

-- AlterTable
ALTER TABLE "attendance_records" ADD COLUMN     "is_early_departure" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "overtime_minutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "undertime_minutes" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "devices" ADD COLUMN     "cpu_load" DOUBLE PRECISION,
ADD COLUMN     "network_status" VARCHAR(50),
ADD COLUMN     "temperature" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "shift_id" UUID;

-- CreateTable
CREATE TABLE "shifts" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "type" "ShiftType" NOT NULL DEFAULT 'FIXED',
    "start_time" VARCHAR(5),
    "end_time" VARCHAR(5),
    "split_start_time" VARCHAR(5),
    "split_end_time" VARCHAR(5),
    "required_hours" DOUBLE PRECISION,
    "late_grace_period_minutes" INTEGER NOT NULL DEFAULT 5,
    "early_leave_grace_period_minutes" INTEGER NOT NULL DEFAULT 15,
    "max_late_minutes" INTEGER DEFAULT 120,
    "overtime_threshold_minutes" INTEGER DEFAULT 30,
    "break_duration_minutes" INTEGER DEFAULT 0,
    "automatic_checkout_time" VARCHAR(5),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holidays" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "holidays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_commands" (
    "id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "command" "DeviceCommandType" NOT NULL,
    "status" "DeviceCommandStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB,
    "result" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "executed_at" TIMESTAMP(3),

    CONSTRAINT "device_commands_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "holidays_date_key" ON "holidays"("date");

-- CreateIndex
CREATE INDEX "device_commands_device_id_idx" ON "device_commands"("device_id");

-- CreateIndex
CREATE INDEX "device_commands_status_idx" ON "device_commands"("status");

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_commands" ADD CONSTRAINT "device_commands_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "devices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
