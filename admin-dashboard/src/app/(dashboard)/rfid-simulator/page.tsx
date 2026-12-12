'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { Device, Employee } from '@/types/api';
import { Button } from '@/components/ui/button';
import { UsosCard } from '@/components/ui/usos-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/lib/i18n-context';
import { useToast } from '@/components/ui/use-toast';
import axios from 'axios';

export default function RFIDSimulatorPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [selectedApiKey, setSelectedApiKey] = useState('');
  const [selectedDevice, setSelectedDevice] = useState('');
  const [selectedRfid, setSelectedRfid] = useState('USOS_RFID_106');
  const [isSimulating, setIsSimulating] = useState(false);

  // Fetch devices from database
  const { data: devicesData, isLoading: loadingDevices } = useQuery({
    queryKey: [...QUERY_KEYS.DEVICES, 0, 100],
    queryFn: async () => {
      const res = await apiClient.get<(Device & { apiKey?: string })[]>('/devices');
      return { items: res.data, total: res.data.length };
    },
  });

  // Fetch employees from database
  const { data: employeesData, isLoading: loadingEmployees } = useQuery({
    queryKey: [...QUERY_KEYS.EMPLOYEES, 0, 100],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Employee[]; total: number }>('/employees?page=1&pageSize=100');
      return { items: res.data.data, total: res.data.total };
    },
  });

  // Auto-select first registered device and populate its X-API-KEY
  useEffect(() => {
    if (devicesData?.items?.length && !selectedDevice) {
      const first = devicesData.items[0];
      setSelectedDevice(first.id);
      if (first.apiKey) {
        setSelectedApiKey(first.apiKey);
      }
    }
  }, [devicesData, selectedDevice]);

  // Auto-select USOS_RFID_106 if present in database
  useEffect(() => {
    if (employeesData?.items?.length && !selectedRfid) {
      const target =
        employeesData.items.find((e) => e.rfidUid === 'USOS_RFID_106') ||
        employeesData.items.find((e) => e.rfidUid);
      if (target?.rfidUid) {
        setSelectedRfid(target.rfidUid);
      }
    }
  }, [employeesData, selectedRfid]);

  const handleDeviceChange = (deviceId: string) => {
    setSelectedDevice(deviceId);
    const found = devicesData?.items?.find((d) => d.id === deviceId);
    if (found?.apiKey) {
      setSelectedApiKey(found.apiKey);
    }
  };

  const handleSimulate = async () => {
    if (!selectedApiKey) {
      toast({ title: 'Error', description: 'Please select a device.', variant: 'destructive' });
      return;
    }
    if (!selectedRfid) {
      toast({ title: 'Error', description: 'Please select an employee RFID.', variant: 'destructive' });
      return;
    }

    setIsSimulating(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'}/attendance`,
        {
          rfidUid: selectedRfid,
          timestamp: new Date().toISOString(),
        },
        {
          headers: {
            'X-API-KEY': selectedApiKey,
          },
        }
      );

      toast({
        title: 'Scan Successful',
        description: `Recorded scan for ${selectedRfid} (HTTP ${res.status})`,
      });
    } catch (error: any) {
      toast({
        title: 'Scan Rejected',
        description: error.response?.data?.message || 'Failed to simulate scan',
        variant: 'destructive',
      });
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('RFID Simulator')}</h2>
        <p className="text-muted-foreground mt-1">
          {t('Test hardware integrations by simulating physical card scans.')}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <UsosCard title={t('Simulate Scan')} headerColor="blue">
          <div className="p-6 space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">{t('Hardware Device')}</label>
              {loadingDevices ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={selectedDevice}
                  onChange={(e) => handleDeviceChange(e.target.value)}
                >
                  <option value="">{t('Select a device...')}</option>
                  {devicesData?.items?.map((device: any) => (
                    <option key={device.id} value={device.id}>
                      {device.deviceName} ({device.location || 'No Location'}) — [{device.connectionStatus}]
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">{t('Device API Key')}</label>
              <input
                type="text"
                placeholder={t('Enter device secret API key (X-API-KEY)')}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={selectedApiKey}
                onChange={(e) => setSelectedApiKey(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">{t('Employee RFID Card (From Database)')}</label>
              {loadingEmployees ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={selectedRfid}
                  onChange={(e) => setSelectedRfid(e.target.value)}
                >
                  <option value="">{t('Select an employee...')}</option>
                  {employeesData?.items
                    ?.filter((emp: any) => emp.rfidUid)
                    .map((emp: any) => (
                      <option key={emp.id} value={emp.rfidUid!}>
                        {emp.firstName} {emp.lastName} ({emp.employeeNumber}) — RFID: {emp.rfidUid}
                      </option>
                    ))}
                  <option value="UNKNOWN_9999">{t('Unknown Card (Trigger Error)')}</option>
                </select>
              )}
            </div>

            <Button
              className="w-full"
              size="lg"
              onClick={handleSimulate}
              disabled={isSimulating}
            >
              {isSimulating ? t('Simulating...') : t('Trigger Scan')}
            </Button>
          </div>
        </UsosCard>

        <UsosCard title={t('Instructions')} headerColor="gray">
          <div className="p-6 space-y-4 text-sm text-muted-foreground">
            <p>
              This simulator and your physical ESP32 connect directly to the backend <code>/api/v1/attendance</code> endpoint using the registered device <code>X-API-KEY</code>.
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li>
                <strong>Registered Device:</strong> <code>#1 (main campus)</code>
              </li>
              <li>
                <strong>Target Employee:</strong> <code>Magdalena Lewandowska (USOS-106)</code>
              </li>
              <li>
                <strong>RFID Sent by ESP32:</strong> <code>USOS_RFID_106</code>
              </li>
            </ul>
          </div>
        </UsosCard>
      </div>
    </div>
  );
}
