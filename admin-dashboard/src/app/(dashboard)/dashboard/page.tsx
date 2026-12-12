'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { DashboardSummary } from '@/types/api';
import { UsosCard, StatRow } from '@/components/ui/usos-card';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import Link from 'next/link';
import { ROUTES } from '@/constants/routes';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { EmployeeDashboard } from '@/components/dashboard/EmployeeDashboard';

export default function DashboardPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: QUERY_KEYS.DASHBOARD_SUMMARY,
    queryFn: async () => {
      const res = await apiClient.get<DashboardSummary>('/dashboard/summary');
      return res.data;
    },
  });

  if (isError) {
    throw new Error('Failed to load dashboard summary');
  }

  if (user?.role === 'EMPLOYEE') {
    return <EmployeeDashboard />;
  }

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold tracking-tight text-university-blue mb-6">{t('Dashboard')}</h2>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Column */}
        <div className="flex flex-col space-y-6">
          <UsosCard title={t('Daily Overview')} headerColor="blue">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex justify-between items-center py-1.5 border-b border-border/40 last:border-0">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-5 w-12 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col">
                <StatRow label={t('Active employees')} value={data?.activeEmployees ?? 0} />
                <StatRow label={t('Attendance')} value={`${data?.attendancePercent ?? 0}%`} />
                <StatRow label={t('Late arrivals')} value={`${data?.latePercent ?? 0}%`} />
                <StatRow label={t('Absence rate')} value={`${data?.absencePercent ?? 0}%`} />
                <StatRow label={t('Total overtime')} value={`${Math.round((data?.totalOvertimeMinutes ?? 0) / 60)}h ${(data?.totalOvertimeMinutes ?? 0) % 60}m`} />
                {isAdmin && (
                  <StatRow label={t('Device health')} value={`${data?.deviceHealthPercent ?? 0}%`} />
                )}
              </div>
            )}
          </UsosCard>

          <UsosCard title={t('Shortcuts')} headerColor="blue">
            <div className="flex flex-col">
              {isAdmin && (
                <Link href={ROUTES.EMPLOYEES} className="flex justify-between items-center py-3 px-4 border-b hover:bg-muted/50 transition-colors">
                  <span className="text-sm font-medium">{t('Employee roster')}</span>
                  <span className="text-muted-foreground">→</span>
                </Link>
              )}
              {isAdmin && (
                <Link href={ROUTES.USERS} className="flex justify-between items-center py-3 px-4 border-b hover:bg-muted/50 transition-colors">
                  <span className="text-sm font-medium">{t('HR & User accounts')}</span>
                  <span className="text-muted-foreground">→</span>
                </Link>
              )}
              <Link href={ROUTES.MANUAL_ATTENDANCE} className="flex justify-between items-center py-3 px-4 border-b hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium">{t('New manual entry')}</span>
                <span className="text-muted-foreground">→</span>
              </Link>
              {isAdmin && (
                <Link href={ROUTES.EMPLOYEES} className="flex justify-between items-center py-3 px-4 border-b hover:bg-muted/50 transition-colors">
                  <span className="text-sm font-medium">{t('RFID assignments')}</span>
                  <span className="text-muted-foreground">→</span>
                </Link>
              )}
              <Link href={ROUTES.ATTENDANCE} className="flex justify-between items-center py-3 px-4 hover:bg-muted/50 transition-colors">
                <span className="text-sm font-medium">{t('Attendance history')}</span>
                <span className="text-muted-foreground">→</span>
              </Link>
            </div>
          </UsosCard>
        </div>

        {/* Center Column */}
        <div className="lg:col-span-2 space-y-6">
          <UsosCard title={t('Attendance trends (Last 3 days)')} headerColor="blue">
            {isLoading ? (
               <div className="p-4 flex space-x-6 items-end h-32">
                 <div className="flex-1 flex flex-col items-center space-y-2">
                   <Skeleton className="h-4 w-8" />
                   <Skeleton className="h-16 w-full rounded-t-sm" />
                   <Skeleton className="h-3 w-12" />
                 </div>
                 <div className="flex-1 flex flex-col items-center space-y-2">
                   <Skeleton className="h-4 w-8" />
                   <Skeleton className="h-24 w-full rounded-t-sm" />
                   <Skeleton className="h-3 w-12" />
                 </div>
                 <div className="flex-1 flex flex-col items-center space-y-2">
                   <Skeleton className="h-4 w-8" />
                   <Skeleton className="h-20 w-full rounded-t-sm" />
                   <Skeleton className="h-3 w-12" />
                 </div>
               </div>
            ) : (
               <div className="p-4 flex space-x-6 items-end h-32">
                 {data?.trends?.map((t, idx) => (
                   <div key={idx} className="flex flex-col items-center flex-1">
                     <span className="text-sm font-bold">{t.present}</span>
                     <div 
                       className="w-full bg-university-blue rounded-t-sm transition-all"
                       style={{ height: `${Math.max(10, (t.present / Math.max(1, data.activeEmployees)) * 100)}%` }}
                     />
                     <span className="text-xs text-muted-foreground mt-2">{t.date.slice(5)}</span>
                   </div>
                 ))}
               </div>
            )}
          </UsosCard>

          <UsosCard title={t('Recent activity')} headerColor="blue">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('EMPLOYEE')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('TIME')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('TYPE')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('SOURCE')}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b">
                      <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-4 w-28" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-5 w-12 rounded-full" /></td>
                      <td className="px-4 py-3"><Skeleton className="h-4 w-14" /></td>
                    </tr>
                  ))
                ) : !data?.recentActivity?.length ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                      {t('No recent scan activity recorded yet.')}
                    </td>
                  </tr>
                ) : (
                  data.recentActivity.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-muted/30">
                      <td className="px-4 py-3 text-university-blue font-medium">{item.employeeName}</td>
                      <td className="px-4 py-3">{format(new Date(item.timestamp), 'dd MMM yyyy HH:mm:ss')}</td>
                      <td className="px-4 py-3">
                        {item.scanType === 'CHECK_OUT' ? (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-bold">{t('OUT')}</span>
                        ) : (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold">{t('IN')}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{t(item.source)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </UsosCard>
        </div>

        {/* Right Column */}
        <div className="flex flex-col">
          <UsosCard title={t("Today's status")} headerColor="green">
            <div className="max-h-[420px] overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/50 border-b sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-muted-foreground">{t('EMPLOYEE')}</th>
                    <th className="px-4 py-3 font-semibold text-muted-foreground">{t('STATUS')}</th>
                    <th className="px-4 py-3 font-semibold text-muted-foreground">{t('ARRIVED / SEEN')}</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <tr key={i} className="border-b">
                        <td className="px-4 py-3 space-y-1.5">
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-3 w-20" />
                        </td>
                        <td className="px-4 py-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
                        <td className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                      </tr>
                    ))
                  ) : !data?.todayStatus?.length ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                        {t('No active employees found.')}
                      </td>
                    </tr>
                  ) : (
                    data.todayStatus.map((emp) => (
                      <tr key={emp.employeeId} className="border-b hover:bg-muted/30">
                        <td className="px-4 py-3">
                          {isAdmin ? (
                            <Link href={`/employees/${emp.employeeId}`} className="text-university-blue hover:underline font-medium">
                              {emp.employeeName}
                            </Link>
                          ) : (
                            <span className="text-university-blue font-medium">{emp.employeeName}</span>
                          )}
                          {emp.department && (
                            <div className="text-[11px] text-muted-foreground">{emp.department}</div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {emp.status === 'PRESENT' && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold">{t('Present')}</span>
                          )}
                          {emp.status === 'LATE' && (
                            <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs font-bold">{t('Late')}</span>
                          )}
                          {emp.status === 'ON_LEAVE' && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">{t('On Leave')}</span>
                          )}
                          {emp.status === 'ABSENT' && (
                            <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold">{t('Absent')}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {emp.checkIn ? format(new Date(emp.checkIn), 'HH:mm:ss') : '-'}
                          {emp.checkOut && (
                            <span className="text-muted-foreground block">Out: {format(new Date(emp.checkOut), 'HH:mm')}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </UsosCard>
        </div>
      </div>

      {/* Department Attendance Breakdown */}
      <UsosCard title={t('Department Attendance')} headerColor="blue">
        <div className="p-4">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="border rounded-lg p-4 space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-2 w-full" />
                  <Skeleton className="h-3 w-28" />
                </div>
              ))}
            </div>
          ) : !data?.departmentBreakdown?.length ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              {t('No department attendance data available.')}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.departmentBreakdown.map((dept) => (
                <div key={dept.department} className="border rounded-lg p-4 bg-card space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{dept.department}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-university-navy/10 text-university-navy dark:bg-university-gold/20 dark:text-university-gold">
                      {dept.attendancePercent}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-600 transition-all"
                      style={{ width: `${dept.attendancePercent}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{t('Total')}: <strong className="text-foreground">{dept.total}</strong></span>
                    <span className="text-green-700 dark:text-green-400">{t('Present')}: <strong>{dept.present}</strong></span>
                    <span className="text-amber-700 dark:text-amber-400">{t('Late')}: <strong>{dept.late}</strong></span>
                    <span className="text-blue-700 dark:text-blue-400">{t('On Leave')}: <strong>{dept.onLeave}</strong></span>
                    <span className="text-red-700 dark:text-red-400">{t('Absent')}: <strong>{dept.absent}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </UsosCard>
    </div>
  );
}
