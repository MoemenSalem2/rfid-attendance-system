'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { AUTH_TOKEN_STORAGE_KEY } from './api-client';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Assuming backend is on port 3001
    const savedToken =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
        : null;
    const socketInstance = io(
      process.env.NEXT_PUBLIC_API_URL?.replace('/api/v1', '').replace('/api', '') ||
        'http://localhost:3001',
      {
        withCredentials: true,
        auth: savedToken ? { token: savedToken } : undefined,
      }
    );

    socketInstance.on('connect', () => {
      console.log('Connected to WebSocket server');
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
      setIsConnected(false);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
