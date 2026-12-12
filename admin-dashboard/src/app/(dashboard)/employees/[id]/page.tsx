'use client';

import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { AttendanceRecord, Employee, PaginatedResponse } from '@/types/api';
import { DataTable } from '@/components/shared/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { UsosCard } from '@/components/ui/usos-card';
import { Button } from '@/components/ui/button';
import { Skeleton, TableRowsSkeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/lib/i18n-context';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, User, CreditCard, CalendarDays, Clock, Pencil } from 'lucide-react';
import { exportToExcel, exportToPDF } from '@/lib/export-utils';
import { useToast } from '@/components/ui/use-toast';
import { Key, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import * as Dialog from '@radix-ui/react-dialog';

export default function EmployeeProfilePage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const params = useParams();
  const queryClient = useQueryClient();
  const id = params.id as string;

  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [isToggling, setIsToggling] = useState(false);
  const [generatedCredentials, setGeneratedCredentials] = useState<{username: string, password: string} | null>(null);
  const [isRfidModalOpen, setIsRfidModalOpen] = useState(false);
  const [rfidInput, setRfidInput] = useState('');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({
    employeeNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    department: '',
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: [...QUERY_KEYS.EMPLOYEE_HISTORY(id), pageIndex, pageSize],
    queryFn: async () => {
      const res = await apiClient.get<{ employee: Employee & { shiftId: string | null }, data: AttendanceRecord[], total: number }>(`/employees/${id}/history`, {
        params: {
          skip: pageIndex * pageSize,
          take: pageSize,
        },
      });
      return res.data;
    },
  });

  const { data: shifts } = useQuery({
    queryKey: ['shifts'],
    queryFn: async () => {
      const res = await apiClient.get<any[]>('/shifts');
      return res.data;
    },
  });

  const updateShiftMutation = useMutation({
    mutationFn: async (shiftId: string | null) => {
      await apiClient.patch(`/employees/${id}`, { shiftId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEE_HISTORY(id) });
      toast({ title: t('Shift Updated'), description: t('Employee shift has been updated.') });
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch(`/employees/${id}`, {
        employeeNumber: editProfileForm.employeeNumber.trim(),
        firstName: editProfileForm.firstName.trim(),
        lastName: editProfileForm.lastName.trim(),
        email: editProfileForm.email.trim() || undefined,
        department: editProfileForm.department.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEE_HISTORY(id) });
      setIsEditProfileOpen(false);
      toast({ title: t('Employee Updated'), description: t('Employee details have been saved.') });
      refetch();
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to update employee.'),
        variant: 'destructive',
      });
    },
  });

  const assignRfidMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(`/employees/${id}/assign-rfid`, { rfidUid: rfidInput.trim() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEE_HISTORY(id) });
      setIsRfidModalOpen(false);
      setRfidInput('');
      toast({ title: t('RFID Updated'), description: t('RFID card UID has been assigned to this employee.') });
      refetch();
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to assign RFID card.'),
        variant: 'destructive',
      });
    },
  });

  const createAccountMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/employees/${id}/create-account`);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEE_HISTORY(id) });
      setGeneratedCredentials(data.credentials);
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error.response?.data?.message || t('Failed to create account.'),
        variant: 'destructive',
      });
    },
  });

  const removeAccountMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.delete(`/employees/${id}/account`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEE_HISTORY(id) });
      toast({
        title: t('Account Removed'),
        description: t('Portal access has been permanently removed for this employee.'),
      });
      refetch();
    },
    onError: (error: any) => {
      toast({
        title: t('Error'),
        description: error.response?.data?.message || t('Failed to remove account.'),
        variant: 'destructive',
      });
    },
  });

  const columns: ColumnDef<AttendanceRecord>[] = [
    {
      accessorKey: 'attendanceDate',
      header: t('Date'),
      cell: ({ row }) => format(new Date(row.getValue('attendanceDate')), 'yyyy-MM-dd'),
    },
    {
      accessorKey: 'checkIn',
      header: t('Check In'),
      cell: ({ row }) => {
        const val = row.getValue('checkIn') as string;
        return val ? format(new Date(val), 'HH:mm:ss') : '-';
      },
    },
    {
      accessorKey: 'checkOut',
      header: t('Check Out'),
      cell: ({ row }) => {
        const val = row.getValue('checkOut') as string;
        return val ? format(new Date(val), 'HH:mm:ss') : '-';
      },
    },
    {
      accessorKey: 'workedMinutes',
      header: t('Worked'),
      cell: ({ row }) => {
        const val = row.getValue('workedMinutes') as number;
        return val ? `${Math.floor(val / 60)}h ${val % 60}m` : '-';
      },
    },
    {
      accessorKey: 'status',
      header: t('Status'),
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        if (!status) return '-';
        return (
          <Badge variant={status === 'ON_TIME' ? 'default' : 'destructive'}>
            {status}
          </Badge>
        );
      },
    },
  ];

  const pageCount = data?.total ? Math.ceil(data.total / pageSize) : -1;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-40 mb-4" />
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-lg border bg-card overflow-hidden md:col-span-1">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="p-6 flex flex-col items-center space-y-4">
              <Skeleton className="h-24 w-24 rounded-full" />
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-4 w-28" />
              <div className="w-full space-y-3 pt-4 border-t">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-6 w-28" />
                </div>
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <div className="flex justify-between items-center">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-7 w-32" />
                </div>
              </div>
              <Skeleton className="h-10 w-full mt-4" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <div className="rounded-lg border bg-card overflow-hidden md:col-span-2">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-40" />
            </div>
            <div className="p-4 space-y-4">
              <div className="flex justify-end space-x-2">
                <Skeleton className="h-8 w-28" />
                <Skeleton className="h-8 w-28" />
              </div>
              <TableRowsSkeleton rows={6} columns={5} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data?.employee) {
    return <div className="p-8 text-center text-red-500">{t('Employee not found')}</div>;
  }

  const employee = data.employee;

  const handleToggleStatus = async () => {
    try {
      setIsToggling(true);
      await apiClient.patch(`/employees/${id}`, {
        isActive: !employee.isActive,
      });
      toast({
        title: 'Status Updated',
        description: `Employee account has been ${employee.isActive ? 'disabled' : 'enabled'}!`,
      });
      queryClient.invalidateQueries();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update employee status.',
        variant: 'destructive',
      });
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" asChild className="mb-4">
        <Link href="/employees">
          <ArrowLeft className="mr-2 h-4 w-4" /> {t('Back to Employees')}
        </Link>
      </Button>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Card */}
        <UsosCard title={t('Employee Profile')} headerColor="blue" className="md:col-span-1">
          <div className="p-6 flex flex-col items-center space-y-4">
            <div className="h-24 w-24 bg-muted rounded-full flex items-center justify-center border-4 border-background shadow-md">
              <User className="h-12 w-12 text-muted-foreground" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold">{employee.firstName} {employee.lastName}</h3>
              <p className="text-sm text-muted-foreground">{employee.department}</p>
            </div>
            <div className="w-full space-y-3 pt-4 border-t">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2"><CreditCard className="w-4 h-4" /> {t('Emp ID')}</span>
                <span className="font-medium">{employee.employeeNumber}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2"><CreditCard className="w-4 h-4" /> {t('RFID')}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs">{employee.rfidUid || '-'}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    onClick={() => {
                      setRfidInput(employee.rfidUid || '');
                      setIsRfidModalOpen(true);
                    }}
                  >
                    {employee.rfidUid ? t('Replace') : t('Assign')}
                  </Button>
                </div>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground flex items-center gap-2"><CalendarDays className="w-4 h-4" /> {t('Status')}</span>
                <Badge variant={employee.isActive ? 'default' : 'secondary'}>
                  {employee.isActive ? t('Active') : t('Disabled')}
                </Badge>
              </div>
              <div className="flex justify-between items-center text-sm pt-2">
                <span className="text-muted-foreground flex items-center gap-2"><Clock className="w-4 h-4" /> {t('Shift')}</span>
                <select 
                  className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                  value={employee.shiftId || ''}
                  onChange={(e) => updateShiftMutation.mutate(e.target.value || null)}
                  disabled={updateShiftMutation.isPending}
                >
                  <option value="">{t('No Shift')}</option>
                  {shifts?.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                  ))}
                </select>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => {
                setEditProfileForm({
                  employeeNumber: employee.employeeNumber,
                  firstName: employee.firstName,
                  lastName: employee.lastName,
                  email: employee.email || '',
                  department: employee.department || '',
                });
                setIsEditProfileOpen(true);
              }}
            >
              <Pencil className="w-4 h-4 mr-2" />
              {t('Edit Employee')}
            </Button>
            <Button 
              variant={employee.isActive ? 'destructive' : 'default'} 
              className="w-full mt-2" 
              onClick={handleToggleStatus}
              disabled={isToggling}
            >
              {employee.isActive ? t('Disable Account') : t('Enable Account')}
            </Button>
            
            {!employee.userId ? (
              <Button 
                variant="outline" 
                className="w-full mt-2" 
                onClick={() => createAccountMutation.mutate()}
                disabled={createAccountMutation.isPending}
              >
                <Key className="w-4 h-4 mr-2" />
                {t('Generate Portal Login')}
              </Button>
            ) : (
              <Button 
                variant="outline" 
                className="w-full mt-2 text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground" 
                onClick={() => removeAccountMutation.mutate()}
                disabled={removeAccountMutation.isPending}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                {t('Remove Portal Access')}
              </Button>
            )}
          </div>
        </UsosCard>

        {/* History Table */}
        <UsosCard title={t('Attendance History')} headerColor="gray" className="md:col-span-2">
          <div className="p-4 space-y-4">
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  if (data?.data) {
                    const formattedData = data.data.map(item => ({
                      'Date': format(new Date(item.attendanceDate), 'yyyy-MM-dd'),
                      'Check In': item.checkIn ? format(new Date(item.checkIn), 'HH:mm:ss') : '-',
                      'Check Out': item.checkOut ? format(new Date(item.checkOut), 'HH:mm:ss') : '-',
                      'Worked Minutes': item.workedMinutes,
                      'Status': item.status || '-'
                    }));
                    exportToExcel(formattedData, `${employee.employeeNumber}_History`);
                  }
                }}
              >
                {t('Export Excel')}
              </Button>
              <Button 
                variant="outline"
                size="sm"
                onClick={() => {
                  if (data?.data) {
                    const formattedData = data.data.map(item => ({
                      date: format(new Date(item.attendanceDate), 'yyyy-MM-dd'),
                      checkIn: item.checkIn ? format(new Date(item.checkIn), 'HH:mm:ss') : '-',
                      checkOut: item.checkOut ? format(new Date(item.checkOut), 'HH:mm:ss') : '-',
                      worked: String(item.workedMinutes),
                      status: item.status || '-'
                    }));
                    exportToPDF(
                      formattedData, 
                      ['date', 'checkIn', 'checkOut', 'worked', 'status'],
                      `${employee.firstName} ${employee.lastName} History`,
                      `${employee.employeeNumber}_History`
                    );
                  }
                }}
              >
                {t('Export PDF')}
              </Button>
            </div>

            <DataTable
              columns={columns}
              data={data?.data || []}
              isLoading={isLoading}
              pageCount={pageCount}
              pagination={{ pageIndex, pageSize }}
              onPaginationChange={(state) => {
                setPageIndex(state.pageIndex);
                setPageSize(state.pageSize);
              }}
            />
          </div>
        </UsosCard>
      </div>

      <Dialog.Root open={isRfidModalOpen} onOpenChange={setIsRfidModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold mb-2">
              {employee.rfidUid ? t('Replace RFID Card') : t('Assign RFID Card')}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground mb-4">
              {t('Scan or type the physical RFID UID for')} {employee.firstName} {employee.lastName}.
            </Dialog.Description>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('RFID Card UID')}</label>
                <Input
                  placeholder="e.g. 50D24545A"
                  value={rfidInput}
                  onChange={(e) => setRfidInput(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsRfidModalOpen(false)}>{t('Cancel')}</Button>
              <Button
                onClick={() => assignRfidMutation.mutate()}
                disabled={assignRfidMutation.isPending || !rfidInput.trim()}
              >
                {assignRfidMutation.isPending ? t('Saving...') : t('Save RFID')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={isEditProfileOpen} onOpenChange={setIsEditProfileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold mb-4">{t('Edit Employee')}</Dialog.Title>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('Employee Number / USOS ID')} *</label>
                <Input
                  value={editProfileForm.employeeNumber}
                  onChange={(e) => setEditProfileForm({ ...editProfileForm, employeeNumber: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">{t('First Name')} *</label>
                  <Input
                    value={editProfileForm.firstName}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">{t('Last Name')} *</label>
                  <Input
                    value={editProfileForm.lastName}
                    onChange={(e) => setEditProfileForm({ ...editProfileForm, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">{t('Email')}</label>
                <Input
                  type="email"
                  value={editProfileForm.email}
                  onChange={(e) => setEditProfileForm({ ...editProfileForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('Department / Faculty')}</label>
                <Input
                  value={editProfileForm.department}
                  onChange={(e) => setEditProfileForm({ ...editProfileForm, department: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsEditProfileOpen(false)}>{t('Cancel')}</Button>
              <Button
                onClick={() => updateProfileMutation.mutate()}
                disabled={updateProfileMutation.isPending || !editProfileForm.employeeNumber || !editProfileForm.firstName || !editProfileForm.lastName}
              >
                {updateProfileMutation.isPending ? t('Saving...') : t('Save Changes')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={!!generatedCredentials} onOpenChange={(open) => !open && setGeneratedCredentials(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-md translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg">
            <Dialog.Title className="text-2xl font-bold tracking-tight text-center">{t('Portal Login Generated')}</Dialog.Title>
            <Dialog.Description className="text-destructive font-bold text-center mt-2 border border-destructive/20 bg-destructive/10 p-3 rounded-md">
              {t('WARNING: Please copy these credentials now. For security reasons, the password will never be shown again!')}
            </Dialog.Description>
            <div className="mt-4 p-6 bg-muted rounded-md font-mono space-y-4">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{t('Username')}</p>
                <p className="text-lg font-medium">{generatedCredentials?.username}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">{t('Password')}</p>
                <p className="text-lg font-medium">{generatedCredentials?.password}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Dialog.Close asChild>
                <Button onClick={() => setGeneratedCredentials(null)}>{t('I have saved these credentials (Close)')}</Button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

    </div>
  );
}
