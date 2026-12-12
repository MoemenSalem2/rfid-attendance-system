'use client';

import { useEffect, useState } from 'react';
import { useSocket } from '@/lib/socket-context';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Bell } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

interface ScanEvent {
  eventId: string;
  employeeName: string;
  department: string;
  deviceName: string;
  location: string;
  scanType: string;
  status: string;
  timestamp: string;
}

export function LiveNotificationOverlay() {
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [notifications, setNotifications] = useState<ScanEvent[]>([]);

  useEffect(() => {
    if (!socket) return;

    const handleScan = (data: ScanEvent) => {
      setNotifications((prev) => [data, ...prev].slice(0, 3)); // Keep last 3
      
      // Auto-refresh all data tables on the screen!
      queryClient.invalidateQueries();

      // Auto dismiss after 5 seconds
      setTimeout(() => {
        setNotifications((prev) => prev.filter(n => n.eventId !== data.eventId));
      }, 5000);
    };

    socket.on('attendance_scan', handleScan);

    return () => {
      socket.off('attendance_scan', handleScan);
    };
  }, [socket]);

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {notifications.map((notif) => (
        <div key={notif.eventId} className="bg-background border shadow-lg rounded-lg p-4 w-[350px] animate-in slide-in-from-right-8 fade-in duration-300">
          <div className="flex items-center gap-2 mb-2">
            <Bell className="w-4 h-4 text-blue-500" />
            <span className="font-bold text-sm">Live Scan: {notif.location || notif.deviceName}</span>
            <span className="ml-auto text-xs text-muted-foreground">{format(new Date(notif.timestamp), 'HH:mm:ss')}</span>
          </div>
          <p className="text-sm">
            <span className="font-semibold">{notif.employeeName}</span> ({notif.department})
          </p>
          <div className="mt-2 flex gap-2">
            <Badge variant="outline">{notif.scanType}</Badge>
            <Badge variant={notif.status === 'ON_TIME' ? 'default' : 'destructive'}>{notif.status}</Badge>
          </div>
        </div>
      ))}
    </div>
  );
}
