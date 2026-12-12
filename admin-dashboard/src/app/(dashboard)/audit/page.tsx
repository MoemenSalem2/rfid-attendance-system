'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { RejectedScan, PaginatedResponse } from '@/types/api';
import { DataTable } from '@/components/shared/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { useI18n } from '@/lib/i18n-context';
import { exportToExcel, exportToPDF } from '@/lib/export-utils';
import { Button } from '@/components/ui/button';

export default function AuditPage() {
  const { t } = useI18n();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [reason, setReason] = useState<string>('');

  const { data, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.AUDIT_REJECTED, pageIndex, pageSize, reason],
    queryFn: async () => {
      const res = await apiClient.get<PaginatedResponse<RejectedScan>>('/audit/rejected-scans', {
        params: {
          page: pageIndex + 1,
          pageSize,
          reason: reason || undefined,
        },
      });
      return res.data;
    },
  });

  const columns: ColumnDef<RejectedScan>[] = [
    {
      accessorKey: 'eventTimestamp',
      header: t('Timestamp'),
      cell: ({ row }) => format(new Date(row.getValue('eventTimestamp')), 'yyyy-MM-dd HH:mm:ss'),
    },
    {
      accessorKey: 'rfidUid',
      header: t('RFID Tag'),
      cell: ({ row }) => <span className="font-mono text-xs">{row.getValue('rfidUid')}</span>,
    },
    {
      accessorKey: 'reason',
      header: t('Rejection Reason'),
    },
    {
      accessorKey: 'deviceId',
      header: t('Device ID'),
      cell: ({ row }) => row.getValue('deviceId') || '-',
    },
    {
      accessorKey: 'employeeId',
      header: t('Employee ID (If matched)'),
      cell: ({ row }) => row.getValue('employeeId') || '-',
    },
  ];

  const pageCount = data?.total ? Math.ceil(data.total / pageSize) : -1;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('Audit Logs')}</h2>
        <p className="text-muted-foreground mt-1">{t('Review rejected attendance scans and security events.')}</p>
      </div>

      <div className="bg-background rounded-lg shadow p-6 space-y-4">
        <div className="flex items-center space-x-2">
          <select
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setPageIndex(0);
            }}
            className="flex h-10 w-[250px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <option value="">{t('All Reasons')}</option>
            <option value="UNKNOWN_RFID">{t('Unknown RFID')}</option>
            <option value="EMPLOYEE_DISABLED">{t('Employee Disabled')}</option>
            <option value="INVALID_DEVICE">{t('Invalid Device')}</option>
            <option value="DUPLICATE_SCAN">{t('Duplicate Scan')}</option>
            <option value="INVALID_TIMESTAMP">{t('Invalid Timestamp')}</option>
          </select>

          <div className="flex space-x-2 ml-auto">
            <Button 
              variant="outline" 
              onClick={() => {
                if (data?.items) {
                  const formattedData = data.items.map(item => ({
                    'Timestamp': format(new Date(item.eventTimestamp), 'yyyy-MM-dd HH:mm:ss'),
                    'RFID Tag': item.rfidUid,
                    'Reason': item.reason,
                    'Device ID': item.deviceId || '-',
                    'Employee ID': item.employeeId || '-'
                  }));
                  exportToExcel(formattedData, 'Audit_Logs');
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
                    time: format(new Date(item.eventTimestamp), 'yyyy-MM-dd HH:mm:ss'),
                    rfid: item.rfidUid,
                    reason: item.reason,
                    deviceId: item.deviceId || '-',
                    empId: item.employeeId || '-'
                  }));
                  exportToPDF(
                    formattedData, 
                    ['time', 'rfid', 'reason', 'deviceId', 'empId'],
                    'Audit Logs',
                    'Audit_Logs'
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
    </div>
  );
}
