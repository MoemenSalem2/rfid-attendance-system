'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { UsosCard } from '@/components/ui/usos-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableRowsSkeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/lib/i18n-context';
import { exportToExcel, exportToPDF, exportToCSV } from '@/lib/export-utils';
import { Download, FileText, FileSpreadsheet } from 'lucide-react';
import { AttendanceRecord } from '@/types/api';

export default function ReportsPage() {
  const { t } = useI18n();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [department, setDepartment] = useState('');
  
  const [columns, setColumns] = useState({
    date: true,
    employeeName: true,
    department: true,
    checkIn: true,
    checkOut: true,
    workedMinutes: true,
    overtimeMinutes: true,
    status: true,
  });

  const { data: records, isLoading, refetch } = useQuery({
    queryKey: ['custom-reports', startDate, endDate, department],
    queryFn: async () => {
      const res = await apiClient.get<{ items: AttendanceRecord[]; total: number }>('/attendance-records', {
        params: {
          fromDate: startDate || undefined,
          toDate: endDate || undefined,
          department: department || undefined,
          page: 1,
          pageSize: 1000,
        },
      });
      return res.data.items || (res.data as any);
    },
    enabled: false, // Don't fetch automatically
  });

  const handleGenerate = () => {
    refetch();
  };

  const prepareExportData = () => {
    if (!records) return [];
    
    return records.map((r: any) => {
      const row: any = {};
      if (columns.date) row['Date'] = r.attendanceDate.split('T')[0];
      if (columns.employeeName) row['Employee'] = r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : 'Unknown';
      if (columns.department) row['Department'] = r.employee?.department || 'N/A';
      if (columns.checkIn) row['Check In'] = r.checkIn ? new Date(r.checkIn).toLocaleTimeString() : '-';
      if (columns.checkOut) row['Check Out'] = r.checkOut ? new Date(r.checkOut).toLocaleTimeString() : '-';
      if (columns.workedMinutes) row['Worked (mins)'] = r.workedMinutes;
      if (columns.overtimeMinutes) row['Overtime (mins)'] = r.overtimeMinutes;
      if (columns.status) row['Status'] = r.status || '-';
      return row;
    });
  };

  const handleExportExcel = () => {
    const data = prepareExportData();
    exportToExcel(data, `Attendance_Report_${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportPDF = () => {
    const data = prepareExportData();
    if (data.length === 0) return;
    const cols = Object.keys(data[0]);
    exportToPDF(data, cols, 'Custom Attendance Report', `Attendance_Report_${new Date().toISOString().split('T')[0]}`);
  };

  const handleExportCSV = () => {
    const data = prepareExportData();
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map((row: any) => headers.map(header => `"${row[header]}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleColumn = (col: keyof typeof columns) => {
    setColumns(prev => ({ ...prev, [col]: !prev[col] }));
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-university-blue">{t('Custom Reports')}</h2>
        <p className="text-muted-foreground mt-1">{t('Filter, group, and export your attendance data.')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Filters */}
        <div className="md:col-span-1 space-y-6">
          <UsosCard title={t('Report Parameters')} headerColor="blue">
            <div className="p-4 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">{t('Start Date')}</label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('End Date')}</label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">{t('Department (Optional)')}</label>
                <Input placeholder={t('e.g. IT')} value={department} onChange={e => setDepartment(e.target.value)} />
              </div>
              
              <hr />
              
              <h4 className="text-sm font-semibold">{t('Columns to Include')}</h4>
              <div className="space-y-2">
                {Object.keys(columns).map((col) => (
                  <label key={col} className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      className="rounded border-gray-300"
                      checked={columns[col as keyof typeof columns]} 
                      onChange={() => toggleColumn(col as keyof typeof columns)} 
                    />
                    <span className="text-sm capitalize">{col.replace(/([A-Z])/g, ' $1').trim()}</span>
                  </label>
                ))}
              </div>

              <Button onClick={handleGenerate} className="w-full mt-4" disabled={isLoading}>
                {isLoading ? t('Generating...') : t('Generate Preview')}
              </Button>
            </div>
          </UsosCard>
        </div>

        {/* Preview and Export */}
        <div className="md:col-span-2">
          <UsosCard title={t('Data Preview & Export')} headerColor="blue">
            <div className="p-4 flex gap-4 border-b bg-muted/20">
              <Button variant="outline" onClick={handleExportPDF} disabled={!records?.length} className="flex-1">
                <FileText className="w-4 h-4 mr-2" /> PDF
              </Button>
              <Button variant="outline" onClick={handleExportExcel} disabled={!records?.length} className="flex-1">
                <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
              </Button>
              <Button variant="outline" onClick={handleExportCSV} disabled={!records?.length} className="flex-1">
                <Download className="w-4 h-4 mr-2" /> CSV
              </Button>
            </div>
            
            <div className="p-4 overflow-auto max-h-[600px]">
              {!records && !isLoading && (
                <div className="text-center py-10 text-muted-foreground">
                  {t('Select parameters and click Generate Preview to load data.')}
                </div>
              )}
              {isLoading && <TableRowsSkeleton rows={6} columns={6} />}
              {records && records.length === 0 && (
                <div className="text-center py-10 text-muted-foreground">{t('No records found for the selected criteria.')}</div>
              )}
              
              {records && records.length > 0 && (
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted/50 sticky top-0">
                    <tr>
                      {columns.date && <th className="px-4 py-2">Date</th>}
                      {columns.employeeName && <th className="px-4 py-2">Employee</th>}
                      {columns.department && <th className="px-4 py-2">Dept</th>}
                      {columns.checkIn && <th className="px-4 py-2">Check In</th>}
                      {columns.checkOut && <th className="px-4 py-2">Check Out</th>}
                      {columns.workedMinutes && <th className="px-4 py-2">Worked</th>}
                      {columns.overtimeMinutes && <th className="px-4 py-2">OT</th>}
                      {columns.status && <th className="px-4 py-2">Status</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r: any) => (
                      <tr key={r.id} className="border-b hover:bg-muted/30">
                        {columns.date && <td className="px-4 py-2">{r.attendanceDate.split('T')[0]}</td>}
                        {columns.employeeName && <td className="px-4 py-2">{r.employee?.firstName} {r.employee?.lastName}</td>}
                        {columns.department && <td className="px-4 py-2">{r.employee?.department || '-'}</td>}
                        {columns.checkIn && <td className="px-4 py-2">{r.checkIn ? new Date(r.checkIn).toLocaleTimeString() : '-'}</td>}
                        {columns.checkOut && <td className="px-4 py-2">{r.checkOut ? new Date(r.checkOut).toLocaleTimeString() : '-'}</td>}
                        {columns.workedMinutes && <td className="px-4 py-2">{r.workedMinutes}</td>}
                        {columns.overtimeMinutes && <td className="px-4 py-2">{r.overtimeMinutes}</td>}
                        {columns.status && <td className="px-4 py-2">{r.status || '-'}</td>}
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
