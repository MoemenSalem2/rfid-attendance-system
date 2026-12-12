'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { Device } from '@/types/api';
import { DataTable } from '@/components/shared/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { useI18n } from '@/lib/i18n-context';
import { UsosCard } from '@/components/ui/usos-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { UploadCloud, Terminal, Plus } from 'lucide-react';
import { DiagnosticsModal } from '@/components/devices/DiagnosticsModal';
import * as Dialog from '@radix-ui/react-dialog';

export default function DevicesPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [connectionStatus, setConnectionStatus] = useState<string>('');
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [newDevice, setNewDevice] = useState({ deviceName: '', location: '' });
  const [createdDeviceKey, setCreatedDeviceKey] = useState<{ deviceName: string; apiKey: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [...QUERY_KEYS.DEVICES, connectionStatus],
    queryFn: async () => {
      const res = await apiClient.get<Device[]>('/devices', {
        params: {
          connectionStatus: connectionStatus || undefined,
        },
      });
      return res.data;
    },
  });

  const { data: otaInfo, refetch: refetchOta } = useQuery({
    queryKey: ['ota-info'],
    queryFn: async () => {
      const res = await apiClient.get('/ota/info');
      return res.data;
    }
  });

  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [firmwareVersion, setFirmwareVersion] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [diagnosticsDevice, setDiagnosticsDevice] = useState<Device | null>(null);

  const registerDeviceMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/devices', {
        deviceName: newDevice.deviceName.trim(),
        location: newDevice.location.trim(),
      });
      return res.data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DEVICES });
      setIsRegisterOpen(false);
      setNewDevice({ deviceName: '', location: '' });
      setCreatedDeviceKey({ deviceName: created.deviceName, apiKey: created.apiKey });
      toast({ title: t('Device Registered'), description: t('Copy the API key now to provision the hardware scanner.') });
    },
    onError: (err: any) => {
      toast({
        title: t('Error'),
        description: err.response?.data?.message || t('Failed to register device.'),
        variant: 'destructive',
      });
    },
  });

  const handleUploadOta = async () => {
    if (!selectedFile || !firmwareVersion) {
      toast({ title: t('Error'), description: t('Please select a file and enter a version.'), variant: 'destructive' });
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('version', firmwareVersion);

    try {
      await apiClient.post('/ota/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast({ title: t('Success'), description: t('Firmware uploaded and ready for devices.') });
      setSelectedFile(null);
      setFirmwareVersion('');
      refetchOta();
    } catch (error) {
      toast({ title: t('Error'), description: t('Failed to upload firmware.'), variant: 'destructive' });
    } finally {
      setIsUploading(false);
    }
  };

  const columns: ColumnDef<Device>[] = [
    {
      accessorKey: 'deviceName',
      header: t('Device Name'),
    },
    {
      accessorKey: 'location',
      header: t('Location'),
      cell: ({ row }) => row.getValue('location') || '-',
    },
    {
      accessorKey: 'connectionStatus',
      header: t('Connection'),
      cell: ({ row }) => {
        const status = row.getValue('connectionStatus') as string;
        return (
          <Badge variant={status === 'ONLINE' ? 'default' : 'destructive'}>
            {status ? t(status) : '-'}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'lastSeen',
      header: t('Last Seen'),
      cell: ({ row }) => {
        const val = row.getValue('lastSeen') as string;
        return val ? formatDistanceToNow(new Date(val), { addSuffix: true }) : t('Never');
      },
    },
    {
      accessorKey: 'firmwareVersion',
      header: t('Firmware'),
      cell: ({ row }) => <span className="font-mono text-xs">{row.getValue('firmwareVersion') || '-'}</span>,
    },
    {
      accessorKey: 'uptime',
      header: t('Uptime'),
      cell: ({ row }) => {
        const up = row.getValue('uptime') as number;
        if (!up) return '-';
        return `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}m`;
      },
    },
    {
      accessorKey: 'networkStatus',
      header: t('Network Link'),
      cell: ({ row }) => {
        const sig = row.getValue('networkStatus') as string;
        if (!sig) return '-';
        return sig; // e.g. "100Mbps", "Connected"
      },
    },
    {
      accessorKey: 'cpuLoad',
      header: t('CPU'),
      cell: ({ row }) => {
        const cpu = row.getValue('cpuLoad') as number;
        return cpu !== undefined && cpu !== null ? `${cpu}%` : '-';
      },
    },
    {
      accessorKey: 'freeHeap',
      header: t('Memory (Free)'),
      cell: ({ row }) => {
        const heap = row.getValue('freeHeap') as number;
        if (!heap) return '-';
        return `${Math.round(heap / 1024)} KB`;
      },
    },
    {
      accessorKey: 'temperature',
      header: t('Temp'),
      cell: ({ row }) => {
        const temp = row.getValue('temperature') as number;
        return temp ? `${temp}°C` : '-';
      },
    },
    {
      accessorKey: 'ipAddress',
      header: t('IP Address'),
      cell: ({ row }) => <span className="font-mono text-xs">{row.getValue('ipAddress') || '-'}</span>,
    },
    {
      accessorKey: 'alerts',
      header: t('Alerts'),
      cell: ({ row }) => {
        const alerts = row.getValue('alerts') as string[];
        if (!alerts || alerts.length === 0) return <span className="text-muted-foreground">-</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {alerts.map((alert) => (
              <Badge key={alert} variant="destructive">{alert}</Badge>
            ))}
          </div>
        );
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={() => setDiagnosticsDevice(row.original)}>
          <Terminal className="w-4 h-4 mr-2" />
          {t('Diagnostics')}
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('Devices')}</h2>
          <p className="text-muted-foreground mt-1">{t('Monitor the health and connection status of RFID edge devices.')}</p>
        </div>
        <Button onClick={() => setIsRegisterOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          {t('Register Device')}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <UsosCard title={t('OTA Firmware Update')} headerColor="blue">
            <div className="p-4 space-y-4">
              <div className="bg-muted/50 p-3 rounded border text-sm">
                <span className="font-semibold">{t('Current Active Version')}:</span> 
                <Badge variant="outline" className="ml-2 font-mono">v{otaInfo?.version || '0.0.0'}</Badge>
              </div>
              
              <div>
                <label className="text-xs font-medium mb-1 block">{t('Version Number')}</label>
                <Input placeholder="e.g. 1.0.5" value={firmwareVersion} onChange={e => setFirmwareVersion(e.target.value)} />
              </div>

              <div>
                <label className="text-xs font-medium mb-1 block">{t('Firmware Binary (.bin)')}</label>
                <Input type="file" accept=".bin" onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
              </div>

              <Button className="w-full" disabled={isUploading || !selectedFile || !firmwareVersion} onClick={handleUploadOta}>
                <UploadCloud className="w-4 h-4 mr-2" />
                {isUploading ? t('Uploading...') : t('Upload & Deploy')}
              </Button>
              <p className="text-[10px] text-muted-foreground mt-2">
                {t('Devices will automatically download this update during their next check-in.')}
              </p>
            </div>
          </UsosCard>
        </div>

        <div className="md:col-span-2 space-y-4 bg-background rounded-lg shadow p-6">
          <div className="flex items-center space-x-2">
          <select
            value={connectionStatus}
            onChange={(e) => setConnectionStatus(e.target.value)}
            className="flex h-10 w-[200px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <option value="">{t('All Statuses')}</option>
            <option value="ONLINE">{t('Online')}</option>
            <option value="OFFLINE">{t('Offline')}</option>
          </select>
        </div>

          <DataTable
            columns={columns}
            data={data || []}
            isLoading={isLoading}
          />
        </div>
      </div>
      
      <DiagnosticsModal 
        device={diagnosticsDevice} 
        onClose={() => setDiagnosticsDevice(null)} 
      />

      <Dialog.Root open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold mb-4">{t('Register New RFID Edge Device')}</Dialog.Title>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('Device Name')} *</label>
                <Input
                  placeholder="e.g. MAIN_GATE_2"
                  value={newDevice.deviceName}
                  onChange={(e) => setNewDevice({ ...newDevice, deviceName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('Location')} *</label>
                <Input
                  placeholder="e.g. Campus North Entrance"
                  value={newDevice.location}
                  onChange={(e) => setNewDevice({ ...newDevice, location: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsRegisterOpen(false)}>{t('Cancel')}</Button>
              <Button
                onClick={() => registerDeviceMutation.mutate()}
                disabled={registerDeviceMutation.isPending || !newDevice.deviceName.trim() || !newDevice.location.trim()}
              >
                {registerDeviceMutation.isPending ? t('Registering...') : t('Register & Issue API Key')}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={!!createdDeviceKey} onOpenChange={(open) => !open && setCreatedDeviceKey(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg border">
            <Dialog.Title className="text-xl font-bold text-center">{t('Device API Key Generated')}</Dialog.Title>
            <Dialog.Description className="text-destructive font-semibold text-xs text-center mt-2 border border-destructive/20 bg-destructive/10 p-3 rounded-md">
              {t('IMPORTANT: Copy this X-API-KEY now for your ESP32 firmware or RFID Simulator. It will not be shown again.')}
            </Dialog.Description>
            <div className="mt-4 p-4 bg-muted rounded-md font-mono text-xs space-y-2 break-all">
              <div>
                <span className="text-muted-foreground block uppercase">{t('Device')}</span>
                <span className="font-bold text-sm">{createdDeviceKey?.deviceName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block uppercase">{t('X-API-KEY')}</span>
                <span className="font-bold text-sm select-all">{createdDeviceKey?.apiKey}</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => setCreatedDeviceKey(null)}>{t('Done')}</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
