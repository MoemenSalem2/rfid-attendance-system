'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n-context';
import { useNavTransition } from '@/components/ui/skeleton';

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const { activePath, startRouteTransition } = useNavTransition();

  const currentPath = activePath || pathname || '';

  const baseLinks = [
    { href: ROUTES.DASHBOARD, label: t('DASHBOARD'), roles: ['ADMIN', 'HR', 'SUPERVISOR', 'EMPLOYEE'] },
    { href: ROUTES.ANALYTICS, label: t('ANALYTICS'), roles: ['ADMIN'] },
    { href: ROUTES.EMPLOYEES, label: t('EMPLOYEES'), roles: ['ADMIN'] },
    { href: ROUTES.USERS, label: t('USERS'), roles: ['ADMIN'] },
    { href: '/reports', label: t('REPORTS'), roles: ['ADMIN'] },
    { href: ROUTES.ATTENDANCE, label: t('ATTENDANCE'), roles: ['ADMIN', 'HR', 'SUPERVISOR'] },
    { href: ROUTES.LEAVES, label: t('LEAVES'), roles: ['ADMIN'] },
    { href: ROUTES.MANUAL_ATTENDANCE, label: t('MANUAL ENTRY'), roles: ['ADMIN', 'HR'] },
    { href: ROUTES.DEVICES, label: t('DEVICES'), roles: ['ADMIN'] },
    { href: '/shifts', label: t('SHIFTS'), roles: ['ADMIN'] },
    { href: ROUTES.AUDIT, label: t('AUDIT LOGS'), roles: ['ADMIN'] },
    { href: '/settings', label: t('SETTINGS'), roles: ['ADMIN', 'HR'] },
  ];

  const links = baseLinks.filter(link => user && link.roles.includes(user.role));

  useEffect(() => {
    links.forEach((link) => {
      router.prefetch(link.href);
    });
  }, [user?.role, router]);

  return (
    <div className="w-full bg-background border-b sticky top-0 z-50 shadow-sm transition-colors">
      <div className="max-w-[1600px] mx-auto px-8 flex items-center space-x-6 overflow-x-auto">
        {links.map((link) => {
          const isActive = currentPath === link.href || currentPath.startsWith(link.href + '/');
          
          return (
            <Link
              key={link.href}
              href={link.href}
              prefetch={true}
              onClick={() => {
                if (pathname !== link.href) {
                  startRouteTransition(link.href);
                }
              }}
              className={cn(
                "py-4 text-sm font-bold tracking-wide transition-colors relative whitespace-nowrap shrink-0",
                isActive ? "text-university-blue" : "text-muted-foreground hover:text-university-blue"
              )}
            >
              {link.label}
              {isActive && (
                <div className="absolute bottom-0 left-0 w-full h-[3px] bg-university-gold" />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
