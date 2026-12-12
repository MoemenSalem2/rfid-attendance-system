'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { AttendanceRecord, PaginatedResponse } from '@/types/api';
import { DataTable } from '@/components/shared/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { UsosCard } from '@/components/ui/usos-card';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n-context';
import { exportToExcel, exportToPDF } from '@/lib/export-utils';

export default function AttendancePage() {
  const { t } = useI18n();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [dateStr, setDateStr] = useState<string>('');

  const { data, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.ATTENDANCE_RECORDS, pageIndex, pageSize, dateStr],
    queryFn: async () => {
      const res = await apiClient.get<PaginatedResponse<AttendanceRecord>>('/attendance-records', {
        params: {
          page: pageIndex + 1,
          pageSize,
          date: dateStr || undefined,
        },
      });
      return res.data;
    },
  });

  const columns: ColumnDef<AttendanceRecord>[] = [
    {
      accessorKey: 'employee.employeeNumber',
      header: t('Emp ID'),
      cell: ({ row }) => <span className="font-medium">{row.original.employee.employeeNumber}</span>,
    },
    {
      accessorKey: 'employee.firstName',
      header: t('Name'),
      cell: ({ row }) => `${row.original.employee.firstName} ${row.original.employee.lastName}`,
    },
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
      accessorKey: 'overtimeMinutes',
      header: t('OT'),
      cell: ({ row }) => {
        const val = row.original.overtimeMinutes as number;
        return val > 0 ? <span className="text-green-600 font-bold">+{Math.floor(val / 60)}h {val % 60}m</span> : '-';
      },
    },
    {
      accessorKey: 'undertimeMinutes',
      header: t('UT'),
      cell: ({ row }) => {
        const val = row.original.undertimeMinutes as number;
        return val > 0 ? <span className="text-red-500 font-bold">-{Math.floor(val / 60)}h {val % 60}m</span> : '-';
      },
    },
    {
      accessorKey: 'isEarlyDeparture',
      header: t('Early Leave'),
      cell: ({ row }) => {
        return row.original.isEarlyDeparture ? <Badge variant="destructive">{t('Yes')}</Badge> : '-';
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
    {
      accessorKey: 'source',
      header: t('Source'),
      cell: ({ row }) => (
        <Badge variant="outline">{row.getValue('source') as string}</Badge>
      ),
    },
  ];

  const pageCount = data?.total ? Math.ceil(data.total / pageSize) : -1;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('Attendance')}</h2>
        <p className="text-muted-foreground mt-1">{t('View and filter daily attendance logs.')}</p>
      </div>

      <UsosCard title={t('Attendance Logs')} headerColor="blue">
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <Input 
              type="date" 
              className="w-[200px]" 
              value={dateStr}
              onChange={(e) => {
                setDateStr(e.target.value);
                setPageIndex(0);
              }}
            />
            <div className="flex space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  if (data?.items) {
                    const formattedData = data.items.map(item => ({
                      'Employee ID': item.employee.employeeNumber,
                      'Name': `${item.employee.firstName} ${item.employee.lastName}`,
                      'Date': format(new Date(item.attendanceDate), 'yyyy-MM-dd'),
                      'Check In': item.checkIn ? format(new Date(item.checkIn), 'HH:mm:ss') : '-',
                      'Check Out': item.checkOut ? format(new Date(item.checkOut), 'HH:mm:ss') : '-',
                      'Worked Minutes': item.workedMinutes,
                      'Status': item.status || '-',
                      'Source': item.source
                    }));
                    exportToExcel(formattedData, 'Attendance_Logs');
                  }
                }}
              >
                {t('Export Excel')}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  if (data?.items) {
                    const formattedData = data.items.map(item => ({
                      empId: item.employee.employeeNumber,
                      name: `${item.employee.firstName} ${item.employee.lastName}`,
                      date: format(new Date(item.attendanceDate), 'yyyy-MM-dd'),
                      checkIn: item.checkIn ? format(new Date(item.checkIn), 'HH:mm:ss') : '-',
                      checkOut: item.checkOut ? format(new Date(item.checkOut), 'HH:mm:ss') : '-',
                      worked: String(item.workedMinutes),
                      status: item.status || '-'
                    }));
                    exportToPDF(
                      formattedData, 
                      ['empId', 'name', 'date', 'checkIn', 'checkOut', 'worked', 'status'],
                      'Attendance Logs',
                      'Attendance_Logs'
                    );
                  }
                }}
              >
                {t('Export PDF')}
              </Button>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={data?.items || []}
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
  );
}
