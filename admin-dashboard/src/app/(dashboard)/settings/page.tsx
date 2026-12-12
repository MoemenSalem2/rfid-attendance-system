'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useI18n } from '@/lib/i18n-context';
import { useAuth } from '@/lib/auth-context';
import { UsosCard } from '@/components/ui/usos-card';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { Shield, Key, Link2, Cpu, RefreshCw, CalendarDays, Trash2, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { QUERY_KEYS } from '@/lib/query-keys';

export default function SettingsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'ADMIN';

  const { data: portalEnabled, isLoading: isPortalLoading } = useQuery({
    queryKey: ['settings', 'SELF_SERVICE_PORTAL_ENABLED'],
    queryFn: async () => {
      const res = await apiClient.get<any>('/settings/SELF_SERVICE_PORTAL_ENABLED');
      return String(res.data) === 'true';
    },
    enabled: isAdmin,
  });

  const [usosBaseUrl, setUsosBaseUrl] = useState('');
  const [usosConsumerKey, setUsosConsumerKey] = useState('');
  const [usosConsumerSecret, setUsosConsumerSecret] = useState('');
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayName, setHolidayName] = useState('');

  const { data: holidays, isLoading: isHolidaysLoading } = useQuery({
    queryKey: ['settings', 'holidays'],
    queryFn: async () => {
      const res = await apiClient.get<Array<{ id: string; date: string; name: string }>>('/settings/holidays/list');
      return res.data;
    },
  });

  const addHolidayMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post('/settings/holidays', { date: holidayDate, name: holidayName.trim() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'holidays'] });
      setHolidayDate('');
      setHolidayName('');
      toast({ title: t('Holiday Saved'), description: t('University holiday calendar updated.') });
    },
    onError: () => {
      toast({ title: t('Error'), description: t('Failed to add holiday.'), variant: 'destructive' });
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/settings/holidays/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'holidays'] });
      toast({ title: t('Holiday Removed') });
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
        description: `Synced ${res.syncedCount} university staff (${res.createdCount} created, ${res.updatedCount} updated).`,
      });
    },
    onError: () => {
      toast({
        title: t('USOS Sync Error'),
        description: t('Failed to synchronize staff from USOS.'),
        variant: 'destructive',
      });
    },
  });

  const { data: usosSettings } = useQuery({
    queryKey: ['settings', 'USOS'],
    queryFn: async () => {
      const [urlRes, keyRes, secretRes] = await Promise.all([
        apiClient.get<any>('/settings/USOS_BASE_URL').catch(() => ({ data: '' })),
        apiClient.get<any>('/settings/USOS_CONSUMER_KEY').catch(() => ({ data: '' })),
        apiClient.get<any>('/settings/USOS_CONSUMER_SECRET').catch(() => ({ data: '' })),
      ]);
      return {
        url: urlRes.data,
        key: keyRes.data,
        secret: secretRes.data,
      };
    },
    enabled: isAdmin,
  });

  useEffect(() => {
    if (usosSettings) {
      setUsosBaseUrl(usosSettings.url || '');
      setUsosConsumerKey(usosSettings.key || '');
      setUsosConsumerSecret(usosSettings.secret || '');
    }
  }, [usosSettings]);

  const saveUsosMutation = useMutation({
    mutationFn: async () => {
      await Promise.all([
        apiClient.post('/settings/USOS_BASE_URL', { value: usosBaseUrl }),
        apiClient.post('/settings/USOS_CONSUMER_KEY', { value: usosConsumerKey }),
        apiClient.post('/settings/USOS_CONSUMER_SECRET', { value: usosConsumerSecret }),
      ]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', 'USOS'] });
      toast({
        title: t('Settings Updated'),
        description: t('USOS API connection settings have been saved.'),
      });
    },
    onError: () => {
      toast({
        title: t('Error'),
        description: t('Failed to save USOS settings.'),
        variant: 'destructive',
      });
    }
  });

  const mutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      await apiClient.post('/settings/SELF_SERVICE_PORTAL_ENABLED', {
        value: enabled ? 'true' : 'false',
      });
    },
    onMutate: async (newStatus) => {
      await queryClient.cancelQueries({ queryKey: ['settings', 'SELF_SERVICE_PORTAL_ENABLED'] });
      const previousStatus = queryClient.getQueryData(['settings', 'SELF_SERVICE_PORTAL_ENABLED']);
      queryClient.setQueryData(['settings', 'SELF_SERVICE_PORTAL_ENABLED'], newStatus);
      return { previousStatus };
    },
    onSuccess: (data, enabled) => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast({
        title: t('Settings Updated'),
        description: enabled 
          ? t('Self-Service Portal has been enabled.') 
          : t('Self-Service Portal has been disabled.'),
      });
    },
    onError: (err, newStatus, context) => {
      if (context?.previousStatus !== undefined) {
        queryClient.setQueryData(['settings', 'SELF_SERVICE_PORTAL_ENABLED'], context.previousStatus);
      }
      toast({
        title: t('Error'),
        description: t('Failed to update settings.'),
        variant: 'destructive',
      });
    },
  });

  const isLoading = (isAdmin && isPortalLoading) || isHolidaysLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-9 w-56 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {Array.from({ length: isAdmin ? 4 : 1 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-card overflow-hidden">
              <div className="h-10 bg-muted/60 px-4 flex items-center">
                <Skeleton className="h-4 w-44" />
              </div>
              <div className="p-6 space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{t('System Settings')}</h2>
        <p className="text-muted-foreground mt-1">
          {isAdmin
            ? t('Manage global application configurations and feature flags.')
            : t('Manage official university holiday calendar.')}
        </p>
      </div>

      {isAdmin && (
        <div className="grid gap-6 md:grid-cols-2">
          <UsosCard title={t('Feature Toggles')} headerColor="blue">
            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="font-medium flex items-center gap-2">
                    <Shield className="w-4 h-4 text-blue-500" />
                    {t('Employee Self-Service Portal')}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {t('Allow standard employees to log in and submit leave requests. If disabled, they will be blocked from logging in.')}
                  </p>
                </div>
                <Switch 
                  checked={portalEnabled} 
                  onCheckedChange={(checked) => mutation.mutate(checked)} 
                  disabled={mutation.isPending}
                />
              </div>
            </div>
          </UsosCard>

          {/* USOS Integration Settings */}
          <UsosCard title={t('USOS Integration (OAuth 1.0a)')} headerColor="gray">
            <div className="p-6 space-y-4">
              <p className="text-sm text-muted-foreground mb-4">
                {t('Configure the API credentials to synchronize Employees and Timetables directly from the university USOS database.')}
              </p>
              
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium flex items-center gap-2 mb-1">
                    <Link2 className="w-4 h-4 text-muted-foreground" /> {t('USOS Base URL')}
                  </label>
                  <Input 
                    value={usosBaseUrl} 
                    onChange={(e) => setUsosBaseUrl(e.target.value)} 
                    placeholder="https://usosapps.vistula.edu.pl/"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium flex items-center gap-2 mb-1">
                    <Key className="w-4 h-4 text-muted-foreground" /> {t('Consumer Key')}
                  </label>
                  <Input 
                    type="password"
                    value={usosConsumerKey} 
                    onChange={(e) => setUsosConsumerKey(e.target.value)} 
                    placeholder="Enter OAuth Consumer Key"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium flex items-center gap-2 mb-1">
                    <Shield className="w-4 h-4 text-muted-foreground" /> {t('Consumer Secret')}
                  </label>
                  <Input 
                    type="password"
                    value={usosConsumerSecret} 
                    onChange={(e) => setUsosConsumerSecret(e.target.value)} 
                    placeholder="Enter OAuth Consumer Secret"
                  />
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <Button 
                    onClick={() => saveUsosMutation.mutate()} 
                    disabled={saveUsosMutation.isPending}
                    className="w-full"
                  >
                    {saveUsosMutation.isPending ? t('Saving...') : t('Save Credentials')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => syncUsosMutation.mutate()}
                    disabled={syncUsosMutation.isPending}
                    className="w-full"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${syncUsosMutation.isPending ? 'animate-spin' : ''}`} />
                    {syncUsosMutation.isPending ? t('Synchronizing with USOS...') : t('Sync Employees from USOS Now')}
                  </Button>
                </div>
              </div>
            </div>
          </UsosCard>
        </div>
      )}

      {/* Holidays (& Developer Tools for Admin only) */}
      <div className={isAdmin ? 'grid gap-6 md:grid-cols-2 mt-6' : 'max-w-2xl'}>
        <UsosCard title={t('University Holidays Calendar')} headerColor="blue">
          <div className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              {t('Configure official university holidays. Any hours worked on these dates are automatically counted as overtime.')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input
                type="date"
                value={holidayDate}
                onChange={(e) => setHolidayDate(e.target.value)}
              />
              <Input
                placeholder={t('Holiday Name')}
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
              />
              <Button
                onClick={() => addHolidayMutation.mutate()}
                disabled={addHolidayMutation.isPending || !holidayDate || !holidayName.trim()}
              >
                <Plus className="w-4 h-4 mr-1" /> {t('Add')}
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pt-2">
              {!holidays?.length ? (
                <p className="text-xs text-muted-foreground">{t('No holidays configured yet.')}</p>
              ) : (
                holidays.map((h) => (
                  <div key={h.id} className="flex items-center justify-between text-sm border rounded px-3 py-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-university-blue" />
                      <span className="font-mono text-xs">{String(h.date).slice(0, 10)}</span>
                      <span className="font-medium">{h.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => deleteHolidayMutation.mutate(h.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </UsosCard>

        {isAdmin && (
          <UsosCard title={t('Developer & Admin Tools')} headerColor="gray">
            <div className="p-6 space-y-6">
              <div className="space-y-2 border-b pb-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Shield className="w-4 h-4 text-university-blue" />
                  {t('User & HR Accounts Management')}
                </h4>
                <p className="text-sm text-muted-foreground">
                  {t('Add multiple HR or Admin accounts, disable old accounts, remove users, and reset passwords via email.')}
                </p>
                <Button asChild className="w-full mt-2">
                  <Link href="/users">
                    {t('Manage HR & System Accounts')}
                  </Link>
                </Button>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-purple-500" />
                  {t('Hardware RFID Simulator')}
                </h4>
                <p className="text-sm text-muted-foreground">
                  {t('A testing utility that mimics a physical ESP32 scanner device. Use this to simulate employee card scans and test attendance logic without physical hardware.')}
                </p>
                <Button asChild variant="outline" className="w-full mt-2">
                  <Link href="/rfid-simulator">
                    {t('Open Hardware Simulator')}
                  </Link>
                </Button>
              </div>
            </div>
          </UsosCard>
        )}
      </div>
    </div>
  );
}
