'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ROUTES } from '@/constants/routes';
import { ROLES, Role } from '@/constants/roles';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Clock,
  Edit,
  Server,
  Activity,
  LogOut,
  BarChart3,
  Cpu,
  CalendarClock,
  Settings,
} from 'lucide-react';
import { Button } from '../ui/button';
import { useI18n } from '@/lib/i18n-context';

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { t } = useI18n();

  if (!user) return null;

  const navItems = [
    {
      title: 'Dashboard',
      href: ROUTES.DASHBOARD,
      icon: LayoutDashboard,
      roles: [ROLES.ADMIN, ROLES.SUPERVISOR],
    },
    {
      title: 'Employees',
      href: ROUTES.EMPLOYEES,
      icon: Users,
      roles: [ROLES.ADMIN, ROLES.HR],
    },
    {
      title: 'Attendance',
      href: ROUTES.ATTENDANCE,
      icon: Clock,
      roles: [ROLES.ADMIN, ROLES.HR, ROLES.SUPERVISOR],
    },
    {
      title: 'Manual Attendance',
      href: ROUTES.MANUAL_ATTENDANCE,
      icon: Edit,
      roles: [ROLES.ADMIN, ROLES.HR],
    },
    {
      title: 'Devices',
      href: ROUTES.DEVICES,
      icon: Server,
      roles: [ROLES.ADMIN],
    },
    {
      title: 'Analytics',
      href: ROUTES.ANALYTICS,
      icon: BarChart3,
      roles: [ROLES.ADMIN, ROLES.HR, ROLES.SUPERVISOR],
    },
    {
      title: 'Shifts',
      href: '/shifts',
      icon: CalendarClock,
      roles: [ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.HR],
    },
    {
      title: 'Audit Logs',
      href: ROUTES.AUDIT,
      icon: Activity,
      roles: [ROLES.ADMIN, ROLES.SUPERVISOR],
    },
    {
      title: 'Settings',
      href: '/settings',
      icon: Settings,
      roles: [ROLES.ADMIN],
    },
  ];

  const visibleNavItems = navItems.filter((item) =>
    (item.roles as readonly Role[]).includes(user.role)
  );

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card px-3 py-4">
      <div className="mb-8 px-4">
        <h1 className="text-xl font-bold">Queue Admin</h1>
        <p className="text-xs text-muted-foreground mt-1">Role: {user.role}</p>
      </div>

      <nav className="flex-1 space-y-1">
        {visibleNavItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <item.icon className="h-4 w-4" />
              {t(item.title)}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t pt-4">
        <div className="px-3 py-2 text-sm text-muted-foreground">
          Logged in as <span className="font-medium text-foreground">{user.username}</span>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          onClick={logout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}
