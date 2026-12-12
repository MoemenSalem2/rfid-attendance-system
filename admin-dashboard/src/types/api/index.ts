import { Role } from '@/constants/roles';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: Role;
}

export interface DashboardSummary {
  presentToday: number;
  absentToday: number;
  lateToday: number;
  onLeaveToday?: number;
  onlineDevices: number;
  offlineDevices: number;
  rejectedScansToday: number;
  manualEntriesToday: number;
  attendancePercent: number;
  latePercent: number;
  absencePercent: number;
  totalOvertimeMinutes: number;
  activeEmployees: number;
  deviceHealthPercent: number;
  trends: { date: string; present: number }[];
  recentActivity?: {
    id: string;
    employeeName: string;
    timestamp: string;
    scanType: 'CHECK_IN' | 'CHECK_OUT';
    source: 'RFID' | 'MANUAL';
  }[];
  todayStatus?: {
    employeeId: string;
    employeeNumber: string;
    employeeName: string;
    department: string | null;
    status: 'PRESENT' | 'LATE' | 'ON_LEAVE' | 'ABSENT';
    checkIn: string | null;
    checkOut: string | null;
    lastSeen: string | null;
  }[];
  departmentBreakdown?: {
    department: string;
    total: number;
    present: number;
    late: number;
    onLeave: number;
    absent: number;
    attendancePercent: number;
  }[];
}

export interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  department: string | null;
  rfidUid: string | null;
  isActive: boolean;
  userId: string | null;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  attendanceDate: string;
  checkIn: string | null;
  checkOut: string | null;
  workedMinutes: number;
  overtimeMinutes: number;
  undertimeMinutes: number;
  isEarlyDeparture: boolean;
  status: 'ON_TIME' | 'LATE' | null;
  source: 'RFID' | 'MANUAL';
  reason: string | null;
  employee: {
    firstName: string;
    lastName: string;
    employeeNumber: string;
  };
}

export interface Device {
  id: string;
  deviceName: string;
  location: string | null;
  lifecycleStatus: 'ACTIVE' | 'DISABLED' | 'MAINTENANCE';
  connectionStatus: 'ONLINE' | 'OFFLINE';
  lastSeen: string | null;
  firmwareVersion: string | null;
  queueSize: number | null;
  freeHeap: number | null;
  uptime: number | null;
  networkStatus?: string | null;
  cpuLoad?: number | null;
  temperature?: number | null;
  ipAddress: string | null;
  alerts: string[];
}

export interface RejectedScan {
  id: string;
  deviceId: string | null;
  employeeId: string | null;
  rfidUid: string;
  reason: 'UNKNOWN_RFID' | 'EMPLOYEE_DISABLED' | 'INVALID_DEVICE' | 'DUPLICATE_SCAN' | 'INVALID_TIMESTAMP';
  eventTimestamp: string;
}

declare global {
  interface Window {
    desktop?: {
      showNotification: (title: string, body: string) => void;
      exportPDF: (data: any) => Promise<void>;
      exportExcel: (data: any) => Promise<void>;
      getVersion: () => Promise<string>;
      openFolder: (path: string) => void;
      saveFile: (content: string, defaultPath: string) => Promise<string | null>;
      openFile: () => Promise<string | null>;
      minimizeToTray: () => void;
      checkForUpdates: () => void;
      restartApplication: () => void;
    };
  }
}
