import { Test, TestingModule } from '@nestjs/testing';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';

describe('DevicesService & Controller - Provisioning and Security', () => {
  let controller: DevicesController;
  let service: DevicesService;
  let reflector: Reflector;

  const mockPrismaService = {
    device: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DevicesController],
      providers: [
        DevicesService,
        { provide: PrismaService, useValue: mockPrismaService },
        Reflector,
      ],
    }).compile();

    controller = module.get<DevicesController>(DevicesController);
    service = module.get<DevicesService>(DevicesService);
    reflector = module.get<Reflector>(Reflector);
  });

  describe('Device Provisioning (registerDevice)', () => {
    it('should generate a secure random API key when apiKey is not provided', async () => {
      mockPrismaService.device.findUnique.mockResolvedValue(null);
      mockPrismaService.device.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'dev-1',
          deviceName: data.deviceName,
          location: data.location,
          apiKey: data.apiKey,
          status: 'ACTIVE',
          createdAt: new Date(),
        })
      );

      const result = await service.registerDevice({
        deviceName: 'MAIN_GATE',
        location: 'Main Gate Entrance',
      });

      expect(result.id).toBe('dev-1');
      expect(result.deviceName).toBe('MAIN_GATE');
      expect(result.apiKey).toBeDefined();
      expect(result.apiKey.startsWith('dev_')).toBe(true);
      expect(result.apiKey.length).toBeGreaterThan(20);
      expect(mockPrismaService.device.create).toHaveBeenCalledTimes(1);
    });

    it('should use the provided apiKey if specified', async () => {
      mockPrismaService.device.findUnique.mockResolvedValue(null);
      mockPrismaService.device.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'dev-2',
          deviceName: data.deviceName,
          location: data.location,
          apiKey: data.apiKey,
          status: 'ACTIVE',
          createdAt: new Date(),
        })
      );

      const result = await service.registerDevice({
        deviceName: 'CUSTOM_GATE',
        location: 'North Gate',
        apiKey: 'secure_custom_key_123456789',
      });

      expect(result.apiKey).toBe('secure_custom_key_123456789');
      expect(mockPrismaService.device.create).toHaveBeenCalledWith({
        data: {
          deviceName: 'CUSTOM_GATE',
          location: 'North Gate',
          apiKey: 'secure_custom_key_123456789',
        },
      });
    });

    it('should throw ConflictException if device with apiKey already exists', async () => {
      mockPrismaService.device.findUnique.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.registerDevice({
          deviceName: 'DUPLICATE_GATE',
          apiKey: 'duplicate_key',
        })
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.device.create).not.toHaveBeenCalled();
    });
  });

  describe('Security and Key Hygiene', () => {
    it('registerDevice endpoint on controller must require ADMIN role', () => {
      const roles = reflector.get<UserRole[]>(ROLES_KEY, DevicesController.prototype.registerDevice);
      expect(roles).toBeDefined();
      expect(roles).toEqual([UserRole.ADMIN]);
    });

    it('findAll must not expose apiKey in its response', async () => {
      mockPrismaService.device.findMany.mockResolvedValue([
        {
          id: 'dev-1',
          deviceName: 'MAIN_GATE',
          location: 'Main Gate Entrance',
          apiKey: 'SUPER_SECRET_KEY',
          status: 'ACTIVE',
          lastSeen: new Date(),
          firmwareVersion: '1.0.0',
          freeHeap: 60000,
          queueSize: 0,
          uptime: 3600,
          networkStatus: 'WIFI_OK',
          cpuLoad: 12.5,
          temperature: 38.0,
          ipAddress: '192.168.1.50',
          createdAt: new Date(),
        },
      ]);

      const list = await service.findAll();
      expect(list.length).toBe(1);
      expect((list[0] as any).apiKey).toBeUndefined();
      expect(list[0].deviceName).toBe('MAIN_GATE');
      expect(list[0].connectionStatus).toBe('ONLINE');
    });

    it('findOne must not expose apiKey in its response', async () => {
      mockPrismaService.device.findUnique.mockResolvedValue({
        id: 'dev-1',
        deviceName: 'MAIN_GATE',
        location: 'Main Gate Entrance',
        apiKey: 'SUPER_SECRET_KEY',
        status: 'ACTIVE',
        lastSeen: new Date(),
        firmwareVersion: '1.0.0',
        freeHeap: 60000,
        queueSize: 0,
        uptime: 3600,
        networkStatus: 'WIFI_OK',
        cpuLoad: 12.5,
        temperature: 38.0,
        ipAddress: '192.168.1.50',
        createdAt: new Date(),
      });

      const device = await service.findOne('dev-1');
      expect((device as any).apiKey).toBeUndefined();
      expect(device.deviceName).toBe('MAIN_GATE');
    });
  });
});
