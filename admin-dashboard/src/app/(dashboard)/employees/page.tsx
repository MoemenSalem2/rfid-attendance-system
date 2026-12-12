'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { Employee } from '@/types/api';
import { DataTable } from '@/components/shared/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { UsosCard } from '@/components/ui/usos-card';
import { useI18n } from '@/lib/i18n-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Plus, RefreshCw, Pencil, Upload, Download, Search, Radio, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import Link from 'next/link';
import ExcelJS from 'exceljs';

interface UsosMatch {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  department?: string;
  email?: string;
  rfidUid?: string;
  inSystem?: boolean;
}

interface ParsedImportRow {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  department?: string;
  email?: string;
  rfidUid?: string;
}

export default function EmployeesPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');

  // Add Employee modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newEmp, setNewEmp] = useState({
    employeeNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    department: '',
    rfidUid: '',
  });

  // USOS Lookup inside Add modal
  const [usosQuery, setUsosQuery] = useState('');
  const [usosMatches, setUsosMatches] = useState<UsosMatch[]>([]);
  const [usosSource, setUsosSource] = useState<string | null>(null);
  const [isCheckingUsos, setIsCheckingUsos] = useState(false);

  // RFID Device Listener inside Add/Edit modals
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [isListeningScan, setIsListeningScan] = useState(false);
  const scanBaselineRef = useRef<string | null>(null);
  const scanTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Edit Employee modal state
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editForm, setEditForm] = useState({
    employeeNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    department: '',
    rfidUid: '',
    isActive: true,
  });

  // Excel Bulk Import modal state
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ParsedImportRow[]>([]);
  const [importFileName, setImportFileName] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.EMPLOYEES, pageIndex, pageSize, search],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Employee[]; total: number }>('/employees', {
        params: {
          skip: pageIndex * pageSize,
          take: pageSize,
          search: search || undefined,
        },
      });
      return {
        items: res.data.data,
        total: res.data.total,
      };
    },
  });

  const { data: devices } = useQuery({
    queryKey: ['devices-list-for-enroll'],
    queryFn: async () => {
      const res = await apiClient.get<any[]>('/devices');
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearInterval(scanTimerRef.current);
    };
  }, []);

  const stopScanListener = () => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    setIsListeningScan(false);
  };

  const startScanListener = async (target: 'add' | 'edit') => {
    stopScanListener();
    setIsListeningScan(true);
    try {
      const baselineRes = await apiClient.get<any>('/employees/latest-scan', {
        params: selectedDeviceId ? { deviceId: selectedDeviceId } : undefined,
      });
      scanBaselineRef.current = baselineRes.data?.scannedAt || null;
    } catch {
      scanBaselineRef.current = null;
    }

    scanTimerRef.current = setInterval(async () => {
      try {
        const res = await apiClient.get<any>('/employees/latest-scan', {
          params: selectedDeviceId ? { deviceId: selectedDeviceId } : undefined,
        });
        const scan = res.data;
        if (scan?.rfidUid && scan.scannedAt !== scanBaselineRef.current) {
          if (target === 'add') {
            setNewEmp((prev) => ({
              ...prev,
              rfidUid: scan.rfidUid,
              ...(scan.employeeNumber && !prev.employeeNumber ? { employeeNumber: scan.employeeNumber } : {}),
            }));
          } else {
            setEditForm((prev) => ({ ...prev, rfidUid: scan.rfidUid }));
          }
          toast({
            title: t('RFID Card Detected'),
            description: `${scan.rfidUid}${scan.deviceName ? ` (${scan.deviceName})` : ''}`,
          });
          stopScanListener();
        }
      } catch {
        // ignore transient polling errors
      }
    }, 1500);
  };

  const handleCheckUsos = async () => {
    const q = (usosQuery || newEmp.employeeNumber || `${newEmp.firstName} ${newEmp.lastName}`).trim();
    if (!q) return;
    setIsCheckingUsos(true);
    try {
      const res = await apiClient.get<{ source: string; matches: UsosMatch[] }>('/employees/usos-lookup', {
        params: { query: q },
      });
      setUsosSource(res.data.source);
      setUsosMatches(res.data.matches || []);
      if (!res.data.matches?.length) {
        toast({ title: t('USOS Check'), description: t('No matching staff record found in USOS.') });
      }
    } catch (err: any) {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('USOS lookup failed.'),
        variant: 'destructive',
      });
    } finally {
      setIsCheckingUsos(false);
    }
  };

  const applyUsosMatch = (match: UsosMatch) => {
    setNewEmp({
      employeeNumber: match.employeeNumber || '',
      firstName: match.firstName || '',
      lastName: match.lastName || '',
      email: match.email || '',
      department: match.department || '',
      rfidUid: match.rfidUid || newEmp.rfidUid || '',
    });
    toast({
      title: t('USOS Verified'),
      description: `${match.firstName} ${match.lastName} (${match.employeeNumber})`,
    });
  };

  const createEmployeeMutation = useMutation({
    mutationFn: async () => {
      const payload: any = {
        employeeNumber: newEmp.employeeNumber.trim(),
        firstName: newEmp.firstName.trim(),
        lastName: newEmp.lastName.trim(),
      };
      if (newEmp.email.trim()) payload.email = newEmp.email.trim();
      if (newEmp.department.trim()) payload.department = newEmp.department.trim();
      if (newEmp.rfidUid.trim()) payload.rfidUid = newEmp.rfidUid.trim();
      const res = await apiClient.post('/employees', payload);
      return res.data;
    },
    onSuccess: () => {
      stopScanListener();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      setIsAddOpen(false);
      setNewEmp({ employeeNumber: '', firstName: '', lastName: '', email: '', department: '', rfidUid: '' });
      setUsosMatches([]);
      setUsosQuery('');
      toast({ title: t('Employee Created'), description: t('New employee has been added to the roster.') });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to create employee.'),
        variant: 'destructive',
      });
    },
  });

  const updateEmployeeMutation = useMutation({
    mutationFn: async () => {
      if (!editingEmp) return;
      const payload: any = {
        employeeNumber: editForm.employeeNumber.trim(),
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        email: editForm.email.trim() || undefined,
        department: editForm.department.trim() || undefined,
        rfidUid: editForm.rfidUid.trim() || undefined,
        isActive: editForm.isActive,
      };
      const res = await apiClient.patch(`/employees/${editingEmp.id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      stopScanListener();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      setEditingEmp(null);
      toast({ title: t('Employee Updated'), description: t('Employee details have been saved.') });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to update employee.'),
        variant: 'destructive',
      });
    },
  });

  const syncUsosMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/employees/sync-usos');
      return res.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      toast({
        title: t('USOS Synchronization Complete'),
        description: `Synced ${res.syncedCount} staff (${res.createdCount} new, ${res.updatedCount} updated).`,
      });
    },
    onError: (err: any) => {
      toast({
        title: t('USOS Sync Failed'),
        description: err.response?.data?.message || t('Could not synchronize employees from USOS.'),
        variant: 'destructive',
      });
    },
  });

  const bulkImportMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/employees/bulk-import', { rows: importRows });
      return res.data;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.EMPLOYEES });
      setIsImportOpen(false);
      setImportRows([]);
      setImportFileName('');
      toast({
        title: t('Excel Import Complete'),
        description: `${res.createdCount} ${t('created')}, ${res.updatedCount} ${t('updated')}, ${res.skippedCount} ${t('skipped')}.`,
      });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to import employees.'),
        variant: 'destructive',
      });
    },
  });

  const handleDownloadTemplate = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Employees');
    sheet.columns = [
      { header: 'employeeNumber', key: 'employeeNumber', width: 18 },
      { header: 'firstName', key: 'firstName', width: 18 },
      { header: 'lastName', key: 'lastName', width: 18 },
      { header: 'department', key: 'department', width: 24 },
      { header: 'email', key: 'email', width: 28 },
      { header: 'rfidUid', key: 'rfidUid', width: 18 },
    ];
    sheet.addRow({
      employeeNumber: 'USOS-201',
      firstName: 'Jan',
      lastName: 'Kowalski',
      department: 'Computer Engineering',
      email: 'j.kowalski@vistula.edu.pl',
      rfidUid: 'USOS_RFID_201',
    });
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vistula_employees_template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);

    try {
      const parsed: ParsedImportRow[] = [];
      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          toast({ title: t('Error'), description: t('CSV file has no data rows.'), variant: 'destructive' });
          return;
        }
        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const idx = (keys: string[]) => headers.findIndex((h) => keys.includes(h));
        const iNum = idx(['employeenumber', 'employee_number', 'id', 'usosid']);
        const iFirst = idx(['firstname', 'first_name', 'first name']);
        const iLast = idx(['lastname', 'last_name', 'last name']);
        const iDept = idx(['department', 'faculty']);
        const iEmail = idx(['email']);
        const iRfid = idx(['rfiduid', 'rfid_uid', 'rfid']);

        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim());
          const employeeNumber = iNum >= 0 ? cols[iNum] : cols[0];
          const firstName = iFirst >= 0 ? cols[iFirst] : cols[1];
          const lastName = iLast >= 0 ? cols[iLast] : cols[2];
          if (employeeNumber && firstName && lastName) {
            parsed.push({
              employeeNumber,
              firstName,
              lastName,
              department: iDept >= 0 ? cols[iDept] : cols[3] || undefined,
              email: iEmail >= 0 ? cols[iEmail] : cols[4] || undefined,
              rfidUid: iRfid >= 0 ? cols[iRfid] : cols[5] || undefined,
            });
          }
        }
      } else {
        const buffer = await file.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer);
        const sheet = workbook.worksheets[0];
        if (!sheet) {
          toast({ title: t('Error'), description: t('No worksheet found in Excel file.'), variant: 'destructive' });
          return;
        }

        const headerRow = sheet.getRow(1);
        const headers: string[] = [];
        headerRow.eachCell((cell, colNumber) => {
          headers[colNumber] = String(cell.value || '').trim().toLowerCase();
        });
        const findCol = (keys: string[]) => headers.findIndex((h) => h && keys.includes(h));
        const cNum = findCol(['employeenumber', 'employee_number', 'id', 'usosid']);
        const cFirst = findCol(['firstname', 'first_name', 'first name']);
        const cLast = findCol(['lastname', 'last_name', 'last name']);
        const cDept = findCol(['department', 'faculty']);
        const cEmail = findCol(['email']);
        const cRfid = findCol(['rfiduid', 'rfid_uid', 'rfid']);

        sheet.eachRow((row, rowNum) => {
          if (rowNum === 1) return;
          const cellVal = (col: number, fallbackCol: number) => {
            const idx = col > 0 ? col : fallbackCol;
            const val = row.getCell(idx).value;
            if (val && typeof val === 'object' && 'text' in val) return String((val as any).text).trim();
            return val !== null && val !== undefined ? String(val).trim() : '';
          };
          const employeeNumber = cellVal(cNum, 1);
          const firstName = cellVal(cFirst, 2);
          const lastName = cellVal(cLast, 3);
          if (employeeNumber && firstName && lastName) {
            parsed.push({
              employeeNumber,
              firstName,
              lastName,
              department: cellVal(cDept, 4) || undefined,
              email: cellVal(cEmail, 5) || undefined,
              rfidUid: cellVal(cRfid, 6) || undefined,
            });
          }
        });
      }

      setImportRows(parsed);
      if (parsed.length === 0) {
        toast({ title: t('Error'), description: t('No valid employee rows found in file.'), variant: 'destructive' });
      }
    } catch (err: any) {
      toast({
        title: t('Error'),
        description: err?.message || t('Could not parse Excel file.'),
        variant: 'destructive',
      });
    }
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmp(emp);
    setEditForm({
      employeeNumber: emp.employeeNumber,
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email || '',
      department: emp.department || '',
      rfidUid: emp.rfidUid || '',
      isActive: emp.isActive,
    });
  };

  const columns: ColumnDef<Employee>[] = [
    {
      accessorKey: 'employeeNumber',
      header: t('ID'),
    },
    {
      accessorKey: 'firstName',
      header: t('First Name'),
    },
    {
      accessorKey: 'lastName',
      header: t('Last Name'),
    },
    {
      accessorKey: 'department',
      header: t('Department'),
      cell: ({ row }) => row.getValue('department') || '-',
    },
    {
      accessorKey: 'rfidUid',
      header: t('RFID'),
      cell: ({ row }) => (
        <span className="font-mono text-xs">
          {row.getValue('rfidUid') || t('Not Assigned')}
        </span>
      ),
    },
    {
      accessorKey: 'isActive',
      header: t('Status'),
      cell: ({ row }) => {
        const isActive = row.getValue('isActive') as boolean;
        return (
          <Badge variant={isActive ? 'default' : 'secondary'}>
            {isActive ? t('Active') : t('Disabled')}
          </Badge>
        );
      },
    },
    {
      id: 'actions',
      header: t('Actions'),
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => openEditModal(row.original)}>
            <Pencil className="w-3.5 h-3.5 mr-1" />
            {t('Edit')}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/employees/${row.original.id}`}>
              {t('View Profile')}
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  const pageCount = data?.total ? Math.ceil(data.total / pageSize) : -1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('Employees')}</h2>
          <p className="text-muted-foreground mt-1">{t('Manage employee records, synchronize with USOS, and assign RFID tags.')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsImportOpen(true)}
          >
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            {t('Import Excel')}
          </Button>
          <Button
            variant="outline"
            onClick={() => syncUsosMutation.mutate()}
            disabled={syncUsosMutation.isPending}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${syncUsosMutation.isPending ? 'animate-spin' : ''}`} />
            {syncUsosMutation.isPending ? t('Syncing USOS...') : t('Sync from USOS')}
          </Button>
          <Button onClick={() => setIsAddOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            {t('Add Employee')}
          </Button>
        </div>
      </div>

      <UsosCard title={t('Employee Roster')} headerColor="blue">
        <div className="p-4">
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
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPageIndex(0);
            }}
            searchPlaceholder={t('Search by name or ID...')}
          />
        </div>
      </UsosCard>

      {/* Add Employee Modal (with USOS Check + RFID Device Scanner) */}
      <Dialog.Root
        open={isAddOpen}
        onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) stopScanListener();
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg max-h-[90vh] overflow-y-auto translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold mb-4">{t('Add New Employee')}</Dialog.Title>

            {/* USOS Check Box */}
            <div className="mb-4 rounded-lg border bg-muted/30 p-3 space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('USOS Verification & Auto-Fill')}
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder={t('Enter USOS ID, name, or email...')}
                  value={usosQuery}
                  onChange={(e) => setUsosQuery(e.target.value)}
                />
                <Button type="button" variant="outline" onClick={handleCheckUsos} disabled={isCheckingUsos}>
                  <Search className="w-4 h-4 mr-1.5" />
                  {isCheckingUsos ? t('Checking...') : t('Check USOS')}
                </Button>
              </div>
              {usosMatches.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] text-muted-foreground">
                    {t('Source')}: <span className="font-semibold">{usosSource}</span> — {t('Click a record to fill form')}
                  </div>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {usosMatches.map((m) => (
                      <button
                        key={m.employeeNumber}
                        type="button"
                        onClick={() => applyUsosMatch(m)}
                        className="w-full text-left px-2.5 py-1.5 rounded border bg-background hover:bg-muted/60 text-xs flex items-center justify-between"
                      >
                        <span>
                          <strong>{m.firstName} {m.lastName}</strong> ({m.employeeNumber}) — {m.department || '-'}
                        </span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('Employee Number / USOS ID')} *</label>
                <Input
                  placeholder="e.g. EMP011 or USOS-204"
                  value={newEmp.employeeNumber}
                  onChange={(e) => setNewEmp({ ...newEmp, employeeNumber: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">{t('First Name')} *</label>
                  <Input
                    placeholder="Jan"
                    value={newEmp.firstName}
                    onChange={(e) => setNewEmp({ ...newEmp, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">{t('Last Name')} *</label>
                  <Input
                    placeholder="Kowalski"
                    value={newEmp.lastName}
                    onChange={(e) => setNewEmp({ ...newEmp, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">{t('Email')}</label>
                <Input
                  type="email"
                  placeholder="j.kowalski@vistula.edu.pl"
                  value={newEmp.email}
                  onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('Department / Faculty')}</label>
                <Input
                  placeholder="Computer Engineering"
                  value={newEmp.department}
                  onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                />
              </div>

              {/* RFID UID + Device Scanner */}
              <div className="rounded-lg border p-3 space-y-2.5 bg-muted/20">
                <label className="text-sm font-medium">{t('RFID Card UID (Optional)')}</label>
                <Input
                  placeholder="e.g. USOS_RFID_201"
                  value={newEmp.rfidUid}
                  onChange={(e) => setNewEmp({ ...newEmp, rfidUid: e.target.value })}
                />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    className="flex h-9 rounded-md border border-input bg-background px-2.5 text-xs flex-1 min-w-[140px]"
                    value={selectedDeviceId}
                    onChange={(e) => setSelectedDeviceId(e.target.value)}
                  >
                    <option value="">{t('Any Registered RFID Scanner')}</option>
                    {devices?.map((d: any) => (
                      <option key={d.id} value={d.id}>
                        {d.deviceName || d.name} ({d.location})
                      </option>
                    ))}
                  </select>
                  {!isListeningScan ? (
                    <Button type="button" variant="outline" size="sm" onClick={() => startScanListener('add')}>
                      <Radio className="w-3.5 h-3.5 mr-1.5" />
                      {t('Scan from RFID Device')}
                    </Button>
                  ) : (
                    <Button type="button" variant="destructive" size="sm" onClick={stopScanListener}>
                      {t('Listening... (Stop)')}
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t('Device API')}: <code className="font-mono">POST /api/employees/device-enroll</code> ({t('Header')}: <code className="font-mono">X-API-KEY</code>)
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>{t('Cancel')}</Button>
              <Button
                onClick={() => createEmployeeMutation.mutate()}
                disabled={createEmployeeMutation.isPending || !newEmp.employeeNumber || !newEmp.firstName || !newEmp.lastName}
              >
                {createEmployeeMutation.isPending ? t('Saving...') : t('Create Employee')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Edit Employee Modal */}
      <Dialog.Root
        open={!!editingEmp}
        onOpenChange={(open) => {
          if (!open) {
            stopScanListener();
            setEditingEmp(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md max-h-[90vh] overflow-y-auto translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold mb-4">{t('Edit Employee')}</Dialog.Title>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('Employee Number / USOS ID')} *</label>
                <Input
                  value={editForm.employeeNumber}
                  onChange={(e) => setEditForm({ ...editForm, employeeNumber: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">{t('First Name')} *</label>
                  <Input
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">{t('Last Name')} *</label>
                  <Input
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">{t('Email')}</label>
                <Input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('Department / Faculty')}</label>
                <Input
                  value={editForm.department}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('RFID Card UID')}</label>
                <div className="flex gap-2">
                  <Input
                    value={editForm.rfidUid}
                    onChange={(e) => setEditForm({ ...editForm, rfidUid: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => (isListeningScan ? stopScanListener() : startScanListener('edit'))}
                  >
                    <Radio className="w-3.5 h-3.5 mr-1" />
                    {isListeningScan ? t('Stop') : t('Scan')}
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="edit-emp-active"
                  type="checkbox"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                />
                <label htmlFor="edit-emp-active" className="text-sm font-medium">
                  {t('Active')}
                </label>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setEditingEmp(null)}>{t('Cancel')}</Button>
              <Button
                onClick={() => updateEmployeeMutation.mutate()}
                disabled={updateEmployeeMutation.isPending || !editForm.employeeNumber || !editForm.firstName || !editForm.lastName}
              >
                {updateEmployeeMutation.isPending ? t('Saving...') : t('Save Changes')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Excel Bulk Import Modal */}
      <Dialog.Root open={isImportOpen} onOpenChange={setIsImportOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-2xl max-h-[90vh] overflow-y-auto translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold mb-2">{t('Import Employees from Excel')}</Dialog.Title>
            <p className="text-sm text-muted-foreground mb-4">
              {t('Upload an .xlsx or .csv file with columns: employeeNumber, firstName, lastName, department, email, rfidUid.')}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-3 rounded-lg border bg-muted/30">
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center px-3 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90">
                  <Upload className="w-4 h-4 mr-2" />
                  {t('Choose Excel / CSV File')}
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    className="hidden"
                    onChange={handleImportFileChange}
                  />
                </label>
                {importFileName && <span className="text-xs font-mono text-muted-foreground">{importFileName}</span>}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate}>
                <Download className="w-4 h-4 mr-1.5" />
                {t('Download Template')}
              </Button>
            </div>

            {importRows.length > 0 && (
              <div className="space-y-2 mb-4">
                <div className="text-xs font-semibold text-muted-foreground">
                  {t('Preview')}: {importRows.length} {t('rows ready to import')}
                </div>
                <div className="max-h-56 overflow-y-auto border rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/60 border-b sticky top-0">
                      <tr>
                        <th className="px-3 py-2">{t('ID')}</th>
                        <th className="px-3 py-2">{t('First Name')}</th>
                        <th className="px-3 py-2">{t('Last Name')}</th>
                        <th className="px-3 py-2">{t('Department')}</th>
                        <th className="px-3 py-2">{t('RFID')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importRows.slice(0, 50).map((r, idx) => (
                        <tr key={idx} className="border-b">
                          <td className="px-3 py-1.5 font-mono">{r.employeeNumber}</td>
                          <td className="px-3 py-1.5">{r.firstName}</td>
                          <td className="px-3 py-1.5">{r.lastName}</td>
                          <td className="px-3 py-1.5">{r.department || '-'}</td>
                          <td className="px-3 py-1.5 font-mono">{r.rfidUid || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsImportOpen(false)}>{t('Cancel')}</Button>
              <Button
                onClick={() => bulkImportMutation.mutate()}
                disabled={bulkImportMutation.isPending || importRows.length === 0}
              >
                {bulkImportMutation.isPending ? t('Importing...') : t('Confirm Import')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
