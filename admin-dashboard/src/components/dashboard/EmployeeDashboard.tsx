'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { UsosCard } from '@/components/ui/usos-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton, TableRowsSkeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';
import { CalendarDays, Send } from 'lucide-react';

export function EmployeeDashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [leaveType, setLeaveType] = useState('VACATION');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const { data: leaves, isLoading: isLoadingLeaves } = useQuery({
    queryKey: ['leaves', user?.id],
    queryFn: async () => {
      const res = await apiClient.get('/leaves');
      return res.data;
    },
  });

  const { data: history, isLoading: isLoadingHistory } = useQuery({
    queryKey: ['employee-history', 'me', 'recent'],
    queryFn: async () => {
      // Fetch recent history via safe /employees/me/history endpoint
      const res = await apiClient.get('/employees/me/history', {
        params: { skip: 0, take: 5 },
      });
      return res.data;
    },
  });

  const submitLeave = useMutation({
    mutationFn: async () => {
      await apiClient.post('/leaves', {
        type: leaveType,
        startDate,
        endDate,
        reason,
      });
    },
    onSuccess: () => {
      toast({ title: t('Leave Request Submitted'), description: t('Your request is pending HR approval.') });
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      setStartDate('');
      setEndDate('');
      setReason('');
    },
    onError: () => {
      toast({ title: t('Error'), description: t('Failed to submit leave request.'), variant: 'destructive' });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-university-blue mb-2">{t('My Portal')}</h2>
        <p className="text-muted-foreground">{t('Welcome back!')} {user?.username}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Col: Request Form */}
        <UsosCard title={t('Request Time Off')} headerColor="blue" className="lg:col-span-1">
          <form 
            className="p-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submitLeave.mutate();
            }}
          >
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('Type')}</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="VACATION">{t('Vacation')}</option>
                <option value="SICK_LEAVE">{t('Sick Leave')}</option>
                <option value="BUSINESS_TRIP">{t('Business Trip')}</option>
                <option value="OTHER">{t('Other')}</option>
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('Start Date')}</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('End Date')}</label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t('Reason')}</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]"
                placeholder={t('Optional notes...')}
              />
            </div>

            <Button type="submit" disabled={submitLeave.isPending} className="w-full">
              <Send className="w-4 h-4 mr-2" />
              {t('Submit Request')}
            </Button>
          </form>
        </UsosCard>

        {/* Center/Right Col: Leaves & History */}
        <div className="lg:col-span-2 space-y-6">
          <UsosCard title={t('My Leave Requests')} headerColor="blue">
            <div className="p-4">
              {isLoadingLeaves ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-8 h-8 rounded-md" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-3 w-40" />
                        </div>
                      </div>
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : leaves?.data?.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4">{t('No leave requests found.')}</div>
              ) : (
                <div className="space-y-3">
                  {leaves?.data?.map((req: any) => (
                    <div key={req.id} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                      <div className="flex items-center gap-3">
                        <CalendarDays className="w-8 h-8 text-muted-foreground p-1.5 bg-muted rounded-md" />
                        <div>
                          <p className="font-semibold text-sm">{req.type.replace('_', ' ')}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(req.startDate), 'MMM d, yyyy')} - {format(new Date(req.endDate), 'MMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                      <Badge variant={req.status === 'APPROVED' ? 'default' : req.status === 'REJECTED' ? 'destructive' : 'secondary'}>
                        {req.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </UsosCard>

          <UsosCard title={t('Recent Attendance')} headerColor="gray">
            <div className="p-4">
              {isLoadingHistory ? (
                <TableRowsSkeleton rows={5} columns={4} />
              ) : history?.data?.length === 0 ? (
                <div className="text-sm text-muted-foreground py-4">{t('No recent scans.')}</div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-muted-foreground">{t('DATE')}</th>
                      <th className="px-4 py-3 font-semibold text-muted-foreground">{t('IN')}</th>
                      <th className="px-4 py-3 font-semibold text-muted-foreground">{t('OUT')}</th>
                      <th className="px-4 py-3 font-semibold text-muted-foreground">{t('STATUS')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history?.data?.map((record: any) => (
                      <tr key={record.id} className="border-b hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">{format(new Date(record.attendanceDate), 'MMM d, yyyy')}</td>
                        <td className="px-4 py-3">{record.checkIn ? format(new Date(record.checkIn), 'HH:mm') : '-'}</td>
                        <td className="px-4 py-3">{record.checkOut ? format(new Date(record.checkOut), 'HH:mm') : '-'}</td>
                        <td className="px-4 py-3">
                          {record.status ? (
                            <Badge variant={record.status === 'ON_TIME' ? 'default' : 'destructive'}>{record.status}</Badge>
                          ) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </UsosCard>
        </div>
      </div>
    </div>
  );
}
