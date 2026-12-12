'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { Employee } from '@/types/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/lib/i18n-context';

export default function ManualAttendancePage() {
  const { t } = useI18n();
  const [employeeId, setEmployeeId] = useState('');
  const [scanType, setScanType] = useState('CHECK_IN');
  const [timestamp, setTimestamp] = useState('');
  const [reason, setReason] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: employeesData, isLoading: isLoadingEmployees } = useQuery({
    queryKey: [...QUERY_KEYS.EMPLOYEES, 'all'],
    queryFn: async () => {
      // Fetch a large list of active employees for the dropdown
      const res = await apiClient.get<{ data: Employee[] }>('/employees', {
        params: { take: 1000 },
      });
      return res.data.data;
    },
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/attendance/manual', {
        employeeId,
        scanType,
        timestamp: new Date(timestamp).toISOString(),
        reason,
      });
      return res.data;
    },
    onSuccess: () => {
      setSuccessMsg('Manual attendance record submitted successfully.');
      setErrorMsg('');
      setEmployeeId('');
      setTimestamp('');
      setReason('');
    },
    onError: (error: any) => {
      setErrorMsg(error.response?.data?.message || 'Failed to submit manual attendance.');
      setSuccessMsg('');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !scanType || !timestamp || !reason) {
      setErrorMsg(t('Please fill out all fields.'));
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('Manual Attendance')}</h2>
        <p className="text-muted-foreground mt-1">{t('Submit manual check-in or check-out for employees.')}</p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{t('Log Attendance')}</CardTitle>
          <CardDescription>{t('All manual entries are strictly audited and permanently logged.')}</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {successMsg && (
              <div className="p-3 text-sm text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-md">
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                {errorMsg}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="employeeId">{t('Employee')}</Label>
              {isLoadingEmployees ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <select
                  id="employeeId"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="" disabled>{t('Select an employee')}</option>
                  {employeesData?.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.employeeNumber} - {emp.firstName} {emp.lastName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scanType">{t('Scan Type')}</Label>
                <select
                  id="scanType"
                  value={scanType}
                  onChange={(e) => setScanType(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="CHECK_IN">{t('Check In')}</option>
                  <option value="CHECK_OUT">{t('Check Out')}</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="timestamp">{t('Date & Time')}</Label>
                <Input
                  id="timestamp"
                  type="datetime-local"
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">{t('Reason for Manual Entry')}</Label>
              <Input
                id="reason"
                type="text"
                placeholder={t('e.g. Forgot RFID Card, System Outage')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? t('Submitting...') : t('Submit Record')}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
