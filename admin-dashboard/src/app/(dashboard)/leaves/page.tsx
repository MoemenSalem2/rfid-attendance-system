'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { UsosCard } from '@/components/ui/usos-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableRowsSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { useI18n } from '@/lib/i18n-context';
import { format } from 'date-fns';
import { Check, X, CalendarDays } from 'lucide-react';

interface LeaveRequestItem {
  id: string;
  employeeId: string;
  type: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  employee?: {
    id: string;
    employeeNumber: string;
    firstName: string;
    lastName: string;
    department: string | null;
  };
}

export default function LeavesPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('');

  const { data, isLoading } = useQuery({
    queryKey: ['leaves', 'all'],
    queryFn: async () => {
      const res = await apiClient.get<{ data: LeaveRequestItem[]; total: number }>('/leaves', {
        params: { skip: 0, take: 200 },
      });
      return res.data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) => {
      const res = await apiClient.patch(`/leaves/${id}/status`, { status });
      return res.data;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      toast({
        title: vars.status === 'APPROVED' ? t('Leave Approved') : t('Leave Rejected'),
        description: t('Employee leave request status has been updated.'),
      });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to update leave status.'),
        variant: 'destructive',
      });
    },
  });

  const filteredItems = (data?.data || []).filter((item) =>
    statusFilter ? item.status === statusFilter : true
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('Leave Requests')}</h2>
          <p className="text-muted-foreground mt-1">
            {t('Review, approve, or reject employee time-off and business trip requests.')}
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="flex h-10 w-[200px] rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">{t('All Statuses')}</option>
          <option value="PENDING">{t('Pending')}</option>
          <option value="APPROVED">{t('Approved')}</option>
          <option value="REJECTED">{t('Rejected')}</option>
        </select>
      </div>

      <UsosCard title={t('Submitted Leave Requests')} headerColor="blue">
        <div className="p-4 overflow-x-auto">
          {isLoading ? (
            <TableRowsSkeleton rows={6} columns={7} />
          ) : filteredItems.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">{t('No leave requests found.')}</div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 border-b">
                <tr>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('EMPLOYEE')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('DEPARTMENT')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('TYPE')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('DATES')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('REASON')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground">{t('STATUS')}</th>
                  <th className="px-4 py-3 font-semibold text-muted-foreground text-right">{t('ACTIONS')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((req) => (
                  <tr key={req.id} className="border-b hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-university-blue">
                      {req.employee
                        ? `${req.employee.firstName} ${req.employee.lastName} (${req.employee.employeeNumber})`
                        : req.employeeId}
                    </td>
                    <td className="px-4 py-3">{req.employee?.department || '-'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <CalendarDays className="w-3.5 h-3.5 text-muted-foreground" />
                        {req.type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {format(new Date(req.startDate), 'yyyy-MM-dd')} → {format(new Date(req.endDate), 'yyyy-MM-dd')}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">{req.reason || '-'}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          req.status === 'APPROVED'
                            ? 'default'
                            : req.status === 'REJECTED'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {req.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {req.status === 'PENDING' ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-green-600 border-green-600 hover:bg-green-50"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ id: req.id, status: 'APPROVED' })}
                          >
                            <Check className="w-3.5 h-3.5 mr-1" /> {t('Approve')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-destructive border-destructive hover:bg-destructive/10"
                            disabled={updateStatusMutation.isPending}
                            onClick={() => updateStatusMutation.mutate({ id: req.id, status: 'REJECTED' })}
                          >
                            <X className="w-3.5 h-3.5 mr-1" /> {t('Reject')}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">{t('Reviewed')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </UsosCard>
    </div>
  );
}

