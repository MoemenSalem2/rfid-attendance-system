'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';
import { UsosCard } from '@/components/ui/usos-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { useI18n } from '@/lib/i18n-context';
import { Badge } from '@/components/ui/badge';
import { Clock, Plus, Trash2 } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';

interface Shift {
  id: string;
  name: string;
  type: 'FIXED' | 'FLEXIBLE' | 'SPLIT' | 'ROTATING';
  startTime: string | null;
  endTime: string | null;
  splitStartTime?: string | null;
  splitEndTime?: string | null;
  requiredHours: number | null;
  maxLateMinutes?: number;
  overtimeThresholdMinutes?: number;
  breakDurationMinutes?: number;
  automaticCheckoutTime?: string | null;
}

export default function ShiftsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newShift, setNewShift] = useState({
    name: '',
    type: 'FIXED',
    startTime: '09:00',
    endTime: '17:00',
    splitStartTime: '13:00',
    splitEndTime: '17:00',
    requiredHours: 8,
    maxLateMinutes: 120,
    overtimeThresholdMinutes: 30,
    breakDurationMinutes: 0,
    automaticCheckoutTime: '23:59',
  });

  const { data: shifts, isLoading } = useQuery({
    queryKey: ['shifts'],
    queryFn: async () => {
      const res = await apiClient.get<Shift[]>('/shifts');
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (shift: any) => {
      const payload: any = { ...shift };
      if (payload.type === 'FLEXIBLE') {
        delete payload.startTime;
        delete payload.endTime;
        delete payload.splitStartTime;
        delete payload.splitEndTime;
      } else if (payload.type !== 'SPLIT') {
        delete payload.splitStartTime;
        delete payload.splitEndTime;
      }
      if (!payload.automaticCheckoutTime) {
        delete payload.automaticCheckoutTime;
      }
      const res = await apiClient.post('/shifts', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      setIsDialogOpen(false);
      toast({ title: t('Shift Created'), description: t('New shift has been added successfully.') });
    },
    onError: () => {
      toast({ title: t('Error'), description: t('Failed to create shift.'), variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/shifts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
      toast({ title: t('Shift Deleted') });
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('Shift Management')}</h2>
          <p className="text-muted-foreground mt-1">{t('Configure working hours, flexible shifts, and overtime policies.')}</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          {t('Create Shift')}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading &&
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="rounded-lg border bg-card overflow-hidden">
              <div className="h-10 bg-muted/60 px-4 flex items-center">
                <Skeleton className="h-4 w-36" />
              </div>
              <div className="p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          ))}
        {shifts?.map((shift) => (
          <UsosCard key={shift.id} title={shift.name} headerColor="blue">
            <div className="p-4 space-y-4">
              <div className="flex justify-between items-center">
                <Badge variant="outline">{shift.type}</Badge>
                <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(shift.id)}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
              
              <div className="flex items-center text-muted-foreground">
                <Clock className="w-4 h-4 mr-2" />
                {shift.type === 'FIXED' || shift.type === 'ROTATING' ? (
                  <span>{shift.startTime} - {shift.endTime}</span>
                ) : shift.type === 'SPLIT' ? (
                  <span>{shift.startTime}-{shift.endTime} & {shift.requiredHours}h gap</span>
                ) : (
                  <span>{shift.requiredHours} {t('Hours Flexible')}</span>
                )}
              </div>
            </div>
          </UsosCard>
        ))}
      </div>

      <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" />
          <Dialog.Content className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] bg-background p-6 shadow-xl rounded-lg">
            <Dialog.Title className="text-xl font-bold mb-4">{t('Create New Shift')}</Dialog.Title>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">{t('Shift Name')}</label>
                <Input value={newShift.name} onChange={e => setNewShift({...newShift, name: e.target.value})} placeholder="e.g. Morning Shift" />
              </div>
              
              <div>
                <label className="text-sm font-medium">{t('Shift Type')}</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={newShift.type}
                  onChange={e => setNewShift({...newShift, type: e.target.value as any})}
                >
                  <option value="FIXED">{t('Fixed Hours (Morning/Evening/Night)')}</option>
                  <option value="FLEXIBLE">{t('Flexible Hours')}</option>
                  <option value="SPLIT">{t('Split Shift')}</option>
                  <option value="ROTATING">{t('Rotating Shift')}</option>
                </select>
              </div>

              {(newShift.type === 'FIXED' || newShift.type === 'ROTATING' || newShift.type === 'SPLIT') && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">{t('Start Time')}</label>
                    <Input type="time" value={newShift.startTime} onChange={e => setNewShift({...newShift, startTime: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-sm font-medium">{t('End Time')}</label>
                    <Input type="time" value={newShift.endTime} onChange={e => setNewShift({...newShift, endTime: e.target.value})} />
                  </div>
                </div>
              )}

              {newShift.type === 'SPLIT' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">{t('Session 2 Start')}</label>
                    <Input type="time" value={newShift.splitStartTime} onChange={e => setNewShift({...newShift, splitStartTime: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-sm font-medium">{t('Session 2 End')}</label>
                    <Input type="time" value={newShift.splitEndTime} onChange={e => setNewShift({...newShift, splitEndTime: e.target.value})} />
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm font-medium">{t('Required Hours (Daily Target for Overtime/Undertime)')}</label>
                <Input type="number" step="0.5" value={newShift.requiredHours} onChange={e => setNewShift({...newShift, requiredHours: Number(e.target.value)})} />
              </div>

              <hr className="my-4" />
              <h4 className="text-sm font-bold text-muted-foreground uppercase">{t('Advanced Rules')}</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium">{t('Max Late (mins)')}</label>
                  <Input type="number" value={newShift.maxLateMinutes} onChange={e => setNewShift({...newShift, maxLateMinutes: Number(e.target.value)})} />
                  <p className="text-[10px] text-muted-foreground mt-1">Beyond this, marked Absent.</p>
                </div>
                <div>
                  <label className="text-xs font-medium">{t('Auto-Checkout Time')}</label>
                  <Input type="time" value={newShift.automaticCheckoutTime || ''} onChange={e => setNewShift({...newShift, automaticCheckoutTime: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-medium">{t('OT Threshold (mins)')}</label>
                  <Input type="number" value={newShift.overtimeThresholdMinutes} onChange={e => setNewShift({...newShift, overtimeThresholdMinutes: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="text-xs font-medium">{t('Break Duration (mins)')}</label>
                  <Input type="number" value={newShift.breakDurationMinutes} onChange={e => setNewShift({...newShift, breakDurationMinutes: Number(e.target.value)})} />
                  <p className="text-[10px] text-muted-foreground mt-1">Subtracted from worked time.</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>{t('Cancel')}</Button>
              <Button onClick={() => createMutation.mutate(newShift)} disabled={createMutation.isPending}>{t('Save')}</Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

    </div>
  );
}
