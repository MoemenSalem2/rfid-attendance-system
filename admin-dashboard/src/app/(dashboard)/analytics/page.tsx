'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { UsosCard } from '@/components/ui/usos-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/lib/i18n-context';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Leaderboard } from '@/components/analytics/Leaderboard';
import { CampusHeatmap } from '@/components/analytics/CampusHeatmap';

export default function AnalyticsPage() {
  const { t } = useI18n();

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.DASHBOARD_ANALYTICS,
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/analytics');
      return res.data;
    },
  });

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
  const PUNCTUALITY_COLORS = ['#22c55e', '#f59e0b', '#ef4444']; // Green, Yellow, Red

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-9 w-48 mb-2" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="col-span-2 rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="h-[300px] p-6 flex items-end gap-4">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="flex-1 rounded-t-md"
                  style={{ height: `${35 + ((i * 17) % 55)}%` }}
                />
              ))}
            </div>
          </div>
          {Array.from({ length: 4 }).map((_, cardIdx) => (
            <div key={cardIdx} className="rounded-lg border bg-card overflow-hidden">
              <div className="h-10 bg-muted/60 px-4 flex items-center">
                <Skeleton className="h-4 w-44" />
              </div>
              <div className="h-[300px] p-6 flex flex-col justify-between">
                <div className="space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <div className="flex items-end gap-3 h-44">
                  {Array.from({ length: 5 }).map((_, barIdx) => (
                    <Skeleton
                      key={barIdx}
                      className="flex-1 rounded-t-md"
                      style={{ height: `${30 + ((barIdx * 23) % 65)}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('Analytics')}</h2>
        <p className="text-muted-foreground mt-1">
          {t('Deep dive into attendance trends and department statistics.')}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Trends Line Chart */}
        <UsosCard title={t('7-Day Attendance Trend')} headerColor="blue" className="col-span-2">
          <div className="h-[300px] p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <RechartsTooltip />
                <Legend />
                <Line type="monotone" dataKey="present" name={t('Employees Present')} stroke="#2563eb" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </UsosCard>

        {/* Department Bar Chart */}
        <UsosCard title={t('Department Attendance (Today)')} headerColor="gray">
          <div className="h-[300px] p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.departments}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <RechartsTooltip />
                <Legend />
                <Bar dataKey="present" name={t('Present')} stackId="a" fill="#3b82f6" />
                <Bar dataKey="absent" name={t('Absent')} stackId="a" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </UsosCard>

        {/* Punctuality Pie Chart */}
        <UsosCard title={t('Punctuality Overview (Today)')} headerColor="gray">
          <div className="h-[300px] p-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.punctuality}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }: any) => `${name} ${(((percent ?? 0) * 100)).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.punctuality.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={PUNCTUALITY_COLORS[index % PUNCTUALITY_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </UsosCard>

        {/* Campus Heatmap */}
        <CampusHeatmap data={data.heatmap || []} />

        {/* Leaderboard */}
        <Leaderboard data={data.leaderboard || []} />
      </div>
    </div>
  );
}
