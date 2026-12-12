export const ROLES = {
  ADMIN: 'ADMIN',
  HR: 'HR',
  SUPERVISOR: 'SUPERVISOR',
  EMPLOYEE: 'EMPLOYEE',
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];
