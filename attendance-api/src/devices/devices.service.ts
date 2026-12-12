import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HeartbeatDto } from './dto/heartbeat.dto';
import { CreateDeviceDto } from './dto/create-device.dto';
import { differenceInSeconds } from 'date-fns';
import { DeviceCommandType, DeviceCommandStatus } from '@prisma/client';
import * as crypto from 'crypto';

@Injectable()
export class DevicesService {
  constructor(private prisma: PrismaService) {}

  async registerDevice(dto: CreateDeviceDto) {
    const apiKey = dto.apiKey || `dev_${crypto.randomBytes(24).toString('hex')}`;

    const existing = await this.prisma.device.findUnique({
      where: { apiKey },
    });

    if (existing) {
      throw new ConflictException('Device with this API key already exists');
    }

    const device = await this.prisma.device.create({
      data: {
        deviceName: dto.deviceName,
        location: dto.location,
        apiKey,
      },
    });

    return {
      id: device.id,
      deviceName: device.deviceName,
      location: device.location,
      apiKey: device.apiKey,
      status: device.status,
      createdAt: device.createdAt,
    };
  }

  async processHeartbeat(deviceId: string, dto: HeartbeatDto, ipAddress: string) {
    await this.prisma.device.update({
      where: { id: deviceId },
      data: {
        lastSeen: new Date(),
        firmwareVersion: dto.firmwareVersion,
        freeHeap: dto.freeHeap,
        queueSize: dto.queueSize,
        uptime: dto.uptime,
        networkStatus: dto.networkStatus,
        cpuLoad: dto.cpuLoad,
        temperature: dto.temperature,
        ipAddress: ipAddress,
      },
    });

    return { success: true };
  }

  async findAll(connectionStatus?: string) {
    const devices = await this.prisma.device.findMany({
      orderBy: { createdAt: 'desc' },
    });

    let mapped = devices.map(d => this.mapDeviceHealth(d));

    if (connectionStatus) {
      mapped = mapped.filter(d => d.connectionStatus === connectionStatus.toUpperCase());
    }

    return mapped;
  }

  async getSummary() {
    const devices = await this.prisma.device.findMany();
    const mapped = devices.map(d => this.mapDeviceHealth(d));

    const online = mapped.filter(d => d.connectionStatus === 'ONLINE').length;
    const offline = mapped.filter(d => d.connectionStatus === 'OFFLINE').length;

    return {
      online,
      offline,
      total: devices.length,
    };
  }

  async findOne(id: string) {
    const device = await this.prisma.device.findUnique({
      where: { id },
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    return this.mapDeviceHealth(device);
  }

  // --- Remote Diagnostics Commands ---

  async queueCommand(deviceId: string, command: DeviceCommandType, payload?: any) {
    const device = await this.prisma.device.findUnique({ where: { id: deviceId } });
    if (!device) throw new NotFoundException('Device not found');

    return this.prisma.deviceCommand.create({
      data: {
        deviceId,
        command,
        payload: payload || {},
        status: DeviceCommandStatus.PENDING,
      },
    });
  }

  async getCommandHistory(deviceId: string) {
    return this.prisma.deviceCommand.findMany({
      where: { deviceId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async getPendingCommand(deviceId: string) {
    // ESP32 polls this to see if it has a pending command
    const pending = await this.prisma.deviceCommand.findFirst({
      where: { deviceId, status: DeviceCommandStatus.PENDING },
      orderBy: { createdAt: 'asc' }, // oldest first
    });

    if (pending) {
      // Mark as sent so it doesn't get picked up twice
      await this.prisma.deviceCommand.update({
        where: { id: pending.id },
        data: { status: DeviceCommandStatus.SENT },
      });
      return {
        id: pending.id,
        command: pending.command,
        payload: pending.payload,
      };
    }

    return { command: null };
  }

  async submitCommandResult(deviceId: string, commandId: string, result: any) {
    const command = await this.prisma.deviceCommand.findUnique({ where: { id: commandId } });
    if (!command || command.deviceId !== deviceId) {
      throw new NotFoundException('Command not found for this device');
    }

    return this.prisma.deviceCommand.update({
      where: { id: commandId },
      data: {
        status: result?.success === false ? DeviceCommandStatus.FAILED : DeviceCommandStatus.COMPLETED,
        result: result,
        executedAt: new Date(),
      },
    });
  }

  private mapDeviceHealth(device: any) {
    const now = new Date();
    let isOnline = false;

    if (device.lastSeen) {
      const diff = differenceInSeconds(now, device.lastSeen);
      isOnline = diff <= 120;
    }

    const connectionStatus = isOnline ? 'ONLINE' : 'OFFLINE';

    const alerts: string[] = [];
    if (!isOnline) {
      alerts.push('OFFLINE');
    }
    if (device.queueSize && device.queueSize > 100) {
      alerts.push('HIGH_QUEUE');
    }
    if (device.freeHeap && device.freeHeap < 50000) {
      alerts.push('LOW_MEMORY');
    }

    return {
      id: device.id,
      deviceName: device.deviceName,
      location: device.location,
      lifecycleStatus: device.status,
      connectionStatus,
      lastSeen: device.lastSeen,
      firmwareVersion: device.firmwareVersion,
      queueSize: device.queueSize,
      freeHeap: device.freeHeap,
      uptime: device.uptime,
      networkStatus: device.networkStatus,
      cpuLoad: device.cpuLoad,
      temperature: device.temperature,
      ipAddress: device.ipAddress,
      alerts,
      lastHeartbeatLatencyMs: null,
    };
  }
}
