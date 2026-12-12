export const QUERY_KEYS = {
  DASHBOARD_SUMMARY: ['dashboard-summary'],
  EMPLOYEES: ['employees'],
  EMPLOYEE: (id: string) => ['employee', id],
  ATTENDANCE_RECORDS: ['attendance-records'],
  ATTENDANCE_SUMMARY: ['attendance-summary'],
  DEVICES: ['devices'],
  DEVICE_SUMMARY: ['device-summary'],
  AUDIT_REJECTED: ['audit-rejected'],
  AUTH_ME: ['auth-me'],
  DASHBOARD_ANALYTICS: ['dashboard-analytics'],
  EMPLOYEE_HISTORY: (id: string) => ['employee-history', id],
} as const;
