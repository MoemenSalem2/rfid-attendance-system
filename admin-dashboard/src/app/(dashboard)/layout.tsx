'use client';

import { useAuth } from '@/lib/auth-context';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useCallback, useRef } from 'react';
import { ROUTES } from '@/constants/routes';
import { TopBar } from '@/components/layout/TopBar';
import { UniversityBanner } from '@/components/layout/UniversityBanner';
import { Navigation } from '@/components/layout/Navigation';
import { SocketProvider } from '@/lib/socket-context';
import { LiveNotificationOverlay } from '@/components/layout/LiveNotificationOverlay';
import { ToastProvider } from '@/components/ui/use-toast';
import {
  Skeleton,
  PageTableSkeleton,
  RouteSkeleton,
  NavTransitionContext,
} from '@/components/ui/skeleton';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || '';
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [showSkeletonOverlay, setShowSkeletonOverlay] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startRouteTransition = useCallback(
    (targetHref: string) => {
      const cleanHref = targetHref.split('?')[0];
      if (!cleanHref || cleanHref === pathname) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      setPendingPath(cleanHref);
      setShowSkeletonOverlay(true);
    },
    [pathname]
  );

  useEffect(() => {
    if (pendingPath && pathname === pendingPath) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setShowSkeletonOverlay(false);
        setPendingPath(null);
      }, 320);
    }
  }, [pathname, pendingPath]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push(ROUTES.LOGIN);
    }
  }, [user, isLoading, router]);

  const handleMainClickCapture = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest?.('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      startRouteTransition(href);
    },
    [startRouteTransition]
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <div className="h-10 border-b px-8 flex items-center justify-between">
          <Skeleton className="h-4 w-48" />
          <div className="flex gap-3">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-20" />
          </div>
        </div>
        <div className="h-24 bg-slate-800/90 px-8 flex flex-col justify-center space-y-2">
          <Skeleton className="h-7 w-72 bg-slate-700" />
          <Skeleton className="h-4 w-48 bg-slate-700" />
        </div>
        <div className="h-14 border-b px-8 flex items-center gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
        <main className="flex-1 w-full max-w-[1600px] mx-auto p-8">
          <PageTableSkeleton />
        </main>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const activePath = pendingPath || pathname;
  const isTransitioning = showSkeletonOverlay || (pendingPath !== null && pendingPath !== pathname);

  return (
    <ToastProvider>
      <SocketProvider>
        <NavTransitionContext.Provider
          value={{ activePath, isTransitioning, startRouteTransition }}
        >
          <div className="flex min-h-screen flex-col bg-background transition-colors">
            <TopBar />
            <UniversityBanner />
            <Navigation />

            <main
              className="flex-1 w-full max-w-[1600px] mx-auto p-8"
              onClickCapture={handleMainClickCapture}
            >
              {isTransitioning && (
                <RouteSkeleton pathname={activePath} />
              )}
              <div className={isTransitioning ? 'hidden' : 'block'}>
                {children}
              </div>
            </main>

            <LiveNotificationOverlay />
          </div>
        </NavTransitionContext.Provider>
      </SocketProvider>
    </ToastProvider>
  );
}
