import { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Device } from '@/types/api';
import { apiClient } from '@/lib/api-client';
import { useToast } from '@/components/ui/use-toast';
import { Terminal, RefreshCw, Server, Settings, CreditCard } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface DiagnosticsModalProps {
  device: Device | null;
  onClose: () => void;
}

export function DiagnosticsModal({ device, onClose }: DiagnosticsModalProps) {
  const { toast } = useToast();
  const [logs, setLogs] = useState<string[]>([]);
  const seenCommandKeys = useRef<Set<string>>(new Set());
  
  // Fetch command history for the device to populate terminal
  const { data: commandHistory, refetch } = useQuery({
    queryKey: ['device-commands', device?.id],
    queryFn: async () => {
      if (!device) return [];
      const res = await apiClient.get(`/devices/${device.id}/commands`);
      return res.data;
    },
    enabled: !!device,
    refetchInterval: 3000, // Poll every 3s to see command updates
  });

  useEffect(() => {
    seenCommandKeys.current.clear();
    if (device) {
      setLogs([`[SYSTEM] Connected to remote diagnostics for ${device.deviceName}...`]);
    } else {
      setLogs([]);
    }
  }, [device]);

  useEffect(() => {
    if (commandHistory && commandHistory.length > 0) {
      const recent = commandHistory[0];
      const key = `${recent.id}:${recent.status}`;
      if (seenCommandKeys.current.has(key)) return;

      if (recent.status === 'COMPLETED') {
        seenCommandKeys.current.add(key);
        const resultString = typeof recent.result === 'object' ? JSON.stringify(recent.result) : recent.result;
        setLogs((prev) => [...prev, `[${recent.command}] SUCCESS: ${resultString}`]);
      } else if (recent.status === 'FAILED') {
        seenCommandKeys.current.add(key);
        setLogs((prev) => [...prev, `[${recent.command}] FAILED`]);
      }
    }
  }, [commandHistory]);

  const sendCommand = async (commandType: string) => {
    if (!device) return;
    setLogs((prev) => [...prev, `[SYSTEM] Queueing command ${commandType}...`]);
    try {
      await apiClient.post(`/devices/${device.id}/commands`, { command: commandType });
      toast({ title: 'Command Sent', description: `${commandType} queued for device.` });
      refetch();
    } catch (e) {
      toast({ title: 'Error', description: `Failed to send ${commandType}`, variant: 'destructive' });
      setLogs((prev) => [...prev, `[SYSTEM] Failed to queue ${commandType}`]);
    }
  };

  if (!device) return null;

  return (
    <Dialog open={!!device} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-2 border-b">
          <DialogTitle className="flex items-center text-university-blue">
            <Terminal className="w-5 h-5 mr-2" />
            Diagnostics: {device.deviceName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden bg-muted/10">
          {/* Actions Sidebar */}
          <div className="w-64 border-r p-4 space-y-4 overflow-y-auto bg-background">
            <h4 className="text-sm font-semibold uppercase text-muted-foreground tracking-wider mb-2">Remote Actions</h4>
            <Button variant="outline" className="w-full justify-start" onClick={() => sendCommand('PING')}>
              <Server className="w-4 h-4 mr-2" /> Ping
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => sendCommand('RESTART')}>
              <RefreshCw className="w-4 h-4 mr-2" /> Restart
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => sendCommand('GET_LOGS')}>
              <Terminal className="w-4 h-4 mr-2" /> View Logs
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => sendCommand('GET_CONFIG')}>
              <Settings className="w-4 h-4 mr-2" /> Check Config
            </Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => sendCommand('TEST_RFID')}>
              <CreditCard className="w-4 h-4 mr-2" /> Test RFID Reader
            </Button>
          </div>

          {/* Terminal View */}
          <div className="flex-1 bg-black text-green-500 font-mono text-sm p-4 overflow-y-auto">
            {logs.map((log, i) => (
              <div key={i} className="mb-1 leading-relaxed whitespace-pre-wrap">{log}</div>
            ))}
            
            <div className="mt-4 flex items-center text-muted-foreground animate-pulse">
              <span>Waiting for device response...</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
