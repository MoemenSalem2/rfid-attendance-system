import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  },
})
export class AttendanceGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('AttendanceGateway');
  private activeClients = 0;

  handleConnection(client: Socket) {
    this.activeClients++;
    this.logger.log(`Client connected: ${client.id}. Total active: ${this.activeClients}`);
  }

  handleDisconnect(client: Socket) {
    this.activeClients--;
    this.logger.log(`Client disconnected: ${client.id}. Total active: ${this.activeClients}`);
  }

  // Called by the AttendanceService when a scan is processed
  broadcastScanEvent(data: any) {
    this.logger.log(`Broadcasting scan event: ${JSON.stringify(data)}`);
    this.server.emit('attendance_scan', data);
  }

  // Listen for explicit ping messages from clients (optional)
  @SubscribeMessage('ping')
  handlePing(@MessageBody() data: any): string {
    return 'pong';
  }
}
