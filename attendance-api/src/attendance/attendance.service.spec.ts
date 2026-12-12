import { Test, TestingModule } from '@nestjs/testing';
import { AttendanceService } from './attendance.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttendanceGateway } from './attendance.gateway';
import { AttendanceStatus, Device, DeviceStatus, ScanType, ShiftType } from '@prisma/client';

describe('AttendanceService - Timezone Correct Shift Calculations', () => {
  let service: AttendanceService;

  const mockDevice: Device = {
    id: 'dev-1',
    deviceName: 'MAIN_GATE',
    apiKey: 'key-123',
    location: 'Main Gate',
    status: DeviceStatus.ACTIVE,
    lastSeen: new Date(),
    firmwareVersion: '1.0.0',
    freeHeap: 50000,
    queueSize: 0,
    uptime: 3600,
    networkStatus: 'OK',
    cpuLoad: 10,
    temperature: 35,
    ipAddress: '192.168.1.100',
    createdAt: new Date(),
  };

  const mockFixedShift = {
    id: 'shift-1',
    name: 'Standard Morning Shift',
    type: ShiftType.FIXED,
    startTime: '09:00',
    endTime: '17:00',
    lateGracePeriodMinutes: 15,
    maxLateMinutes: 120, // 2 hours -> after 11:00 Warsaw is ABSENT
    earlyLeaveGracePeriodMinutes: 10, // 10 mins -> before 16:50 Warsaw is early departure
    requiredHours: 8,
    breakDurationMinutes: 0,
    overtimeThresholdMinutes: 15,
    automaticCheckoutTime: '18:00',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockEmployee = {
    id: 'emp-1',
    employeeNumber: 'EMP001',
    firstName: 'Jan',
    lastName: 'Kowalski',
    department: 'Engineering',
    email: 'jan@example.com',
    rfidUid: 'CARD_123',
    isActive: true,
    shift: mockFixedShift,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    employee: {
      findUnique: jest.fn(),
    },
    attendanceEvent: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    attendanceRecord: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    holiday: {
      findUnique: jest.fn(),
    },
    device: {
      update: jest.fn().mockResolvedValue({}),
    },
    manualAttendanceLog: {
      create: jest.fn(),
    },
    rejectedAttendanceEvent: {
      create: jest.fn(),
    },
  };

  const mockGateway = {
    broadcastScanEvent: jest.fn(),
  };

  const originalTz = process.env.TZ;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.TZ = originalTz;

    mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
    mockPrismaService.attendanceEvent.findFirst.mockResolvedValue(null);
    mockPrismaService.holiday.findUnique.mockResolvedValue(null);
    mockPrismaService.attendanceEvent.create.mockImplementation(({ data }) =>
      Promise.resolve({ ...data, receivedAt: new Date() })
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: AttendanceGateway, useValue: mockGateway },
      ],
    }).compile();

    service = module.get<AttendanceService>(AttendanceService);
  });

  afterAll(() => {
    process.env.TZ = originalTz;
  });

  describe('Summer Date (CEST = UTC+2, e.g. 2026-07-15)', () => {
    // 09:00 Warsaw = 07:00:00 UTC
    // Late grace 15m = 09:15:00 Warsaw = 07:15:00 UTC
    // Absent threshold 120m = 11:00:00 Warsaw = 09:00:00 UTC
    // 17:00 Warsaw = 15:00:00 UTC, early grace 10m = 16:50:00 Warsaw = 14:50:00 UTC

    it('exactly on time (09:00 Warsaw = 07:00 UTC) -> ON_TIME', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-07-15T07:00:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ON_TIME,
        }),
      });
    });

    it('late but within grace (09:14 Warsaw = 07:14 UTC) -> ON_TIME', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-07-15T07:14:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ON_TIME,
        }),
      });
    });

    it('late beyond grace (09:16 Warsaw = 07:16 UTC) -> LATE', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-07-15T07:16:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.LATE,
        }),
      });
    });

    it('past absent threshold (11:05 Warsaw = 09:05 UTC) -> ABSENT', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-07-15T09:05:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ABSENT,
        }),
      });
    });

    it('checkout before early-departure threshold (16:45 Warsaw = 14:45 UTC < 16:50 Warsaw) -> isEarlyDeparture = true', async () => {
      const existingCheckIn = new Date('2026-07-15T07:00:00.000Z');
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue({
        id: 'rec-1',
        employeeId: 'emp-1',
        checkIn: existingCheckIn,
        workedMinutes: 0,
      });
      mockPrismaService.attendanceRecord.update.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-07-15T14:45:00.000Z', // 16:45 Warsaw
      });

      expect(mockPrismaService.attendanceRecord.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: expect.objectContaining({
          isEarlyDeparture: true,
        }),
      });
    });

    it('checkout after required time (17:05 Warsaw = 15:05 UTC) -> isEarlyDeparture = false', async () => {
      const existingCheckIn = new Date('2026-07-15T07:00:00.000Z');
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue({
        id: 'rec-1',
        employeeId: 'emp-1',
        checkIn: existingCheckIn,
        workedMinutes: 0,
      });
      mockPrismaService.attendanceRecord.update.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-07-15T15:05:00.000Z', // 17:05 Warsaw
      });

      expect(mockPrismaService.attendanceRecord.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: expect.objectContaining({
          isEarlyDeparture: false,
        }),
      });
    });
  });

  describe('Winter Date (CET = UTC+1, e.g. 2026-01-15)', () => {
    // 09:00 Warsaw = 08:00:00 UTC
    // Late grace 15m = 09:15:00 Warsaw = 08:15:00 UTC
    // Absent threshold 120m = 11:00:00 Warsaw = 10:00:00 UTC
    // 17:00 Warsaw = 16:00:00 UTC, early grace 10m = 16:50:00 Warsaw = 15:50:00 UTC

    it('exactly on time (09:00 Warsaw = 08:00 UTC) -> ON_TIME', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-01-15T08:00:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ON_TIME,
        }),
      });
    });

    it('late but within grace (09:14 Warsaw = 08:14 UTC) -> ON_TIME', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-01-15T08:14:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ON_TIME,
        }),
      });
    });

    it('late beyond grace (09:16 Warsaw = 08:16 UTC) -> LATE', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-01-15T08:16:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.LATE,
        }),
      });
    });

    it('past absent threshold (11:05 Warsaw = 10:05 UTC) -> ABSENT', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-01-15T10:05:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ABSENT,
        }),
      });
    });

    it('checkout before early-departure threshold in winter (16:45 Warsaw = 15:45 UTC < 16:50 Warsaw) -> isEarlyDeparture = true', async () => {
      const existingCheckIn = new Date('2026-01-15T08:00:00.000Z');
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue({
        id: 'rec-1',
        employeeId: 'emp-1',
        checkIn: existingCheckIn,
        workedMinutes: 0,
      });
      mockPrismaService.attendanceRecord.update.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-01-15T15:45:00.000Z', // 16:45 Warsaw
      });

      expect(mockPrismaService.attendanceRecord.update).toHaveBeenCalledWith({
        where: { id: 'rec-1' },
        data: expect.objectContaining({
          isEarlyDeparture: true,
        }),
      });
    });
  });

  describe('DST Transition Date (March 29, 2026: UTC+2 begins)', () => {
    // 09:00 Warsaw = 07:00:00 UTC
    // Late grace 15m = 09:15:00 Warsaw = 07:15:00 UTC
    // Absent threshold 120m = 11:00:00 Warsaw = 09:00:00 UTC

    it('on time on DST transition day (09:00 Warsaw = 07:00 UTC) -> ON_TIME', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-03-29T07:00:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ON_TIME,
        }),
      });
    });

    it('late on DST transition day (09:20 Warsaw = 07:20 UTC) -> LATE', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-03-29T07:20:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.LATE,
        }),
      });
    });

    it('absent on DST transition day (11:15 Warsaw = 09:15 UTC) -> ABSENT', async () => {
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
      mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'rec-1', ...data })
      );

      await service.createAttendance(mockDevice, {
        rfidUid: 'CARD_123',
        timestamp: '2026-03-29T09:15:00.000Z',
      });

      expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: AttendanceStatus.ABSENT,
        }),
      });
    });
  });

  describe('runAutoCheckout - Europe/Warsaw Calculation without fixed offset', () => {
    it('generates 16:00:00 UTC checkout for 18:00 Warsaw auto-checkout in Summer (UTC+2)', async () => {
      const summerAttendanceDate = new Date(Date.UTC(2026, 6, 15)); // 2026-07-15
      mockPrismaService.attendanceRecord.findMany.mockResolvedValue([
        {
          id: 'rec-summer',
          employeeId: 'emp-1',
          attendanceDate: summerAttendanceDate,
          checkIn: new Date('2026-07-15T07:00:00.000Z'),
          checkOut: null,
          employee: mockEmployee,
        },
      ]);

      // Mock manual attendance creation
      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue({
        id: 'rec-summer',
        employeeId: 'emp-1',
        attendanceDate: summerAttendanceDate,
        checkIn: new Date('2026-07-15T07:00:00.000Z'),
        checkOut: null,
      });
      mockPrismaService.attendanceRecord.update.mockResolvedValue({});

      await service.runAutoCheckout();

      expect(mockPrismaService.attendanceRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-summer' },
          data: expect.objectContaining({
            checkOut: new Date('2026-07-15T16:00:00.000Z'), // 18:00 Warsaw = 16:00 UTC
          }),
        })
      );
    });

    it('generates 17:00:00 UTC checkout for 18:00 Warsaw auto-checkout in Winter (UTC+1)', async () => {
      const winterAttendanceDate = new Date(Date.UTC(2026, 0, 15)); // 2026-01-15
      mockPrismaService.attendanceRecord.findMany.mockResolvedValue([
        {
          id: 'rec-winter',
          employeeId: 'emp-1',
          attendanceDate: winterAttendanceDate,
          checkIn: new Date('2026-01-15T08:00:00.000Z'),
          checkOut: null,
          employee: mockEmployee,
        },
      ]);

      mockPrismaService.attendanceRecord.findUnique.mockResolvedValue({
        id: 'rec-winter',
        employeeId: 'emp-1',
        attendanceDate: winterAttendanceDate,
        checkIn: new Date('2026-01-15T08:00:00.000Z'),
        checkOut: null,
      });
      mockPrismaService.attendanceRecord.update.mockResolvedValue({});

      await service.runAutoCheckout();

      expect(mockPrismaService.attendanceRecord.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'rec-winter' },
          data: expect.objectContaining({
            checkOut: new Date('2026-01-15T17:00:00.000Z'), // 18:00 Warsaw = 17:00 UTC (not 16:00!)
          }),
        })
      );
    });
  });

  describe('Machine/Server Timezone Independence in Service', () => {
    it('produces identical business status whether server TZ is UTC or America/New_York', async () => {
      for (const tz of ['UTC', 'America/New_York', 'Asia/Tokyo']) {
        process.env.TZ = tz;

        mockPrismaService.attendanceRecord.findUnique.mockResolvedValue(null);
        mockPrismaService.attendanceRecord.create.mockImplementation(({ data }) =>
          Promise.resolve({ id: 'rec-1', ...data })
        );

        // 09:16 Warsaw on 2026-07-15 is late
        await service.createAttendance(mockDevice, {
          rfidUid: 'CARD_123',
          timestamp: '2026-07-15T07:16:00.000Z',
        });

        expect(mockPrismaService.attendanceRecord.create).toHaveBeenCalledWith({
          data: expect.objectContaining({
            status: AttendanceStatus.LATE,
          }),
        });

        jest.clearAllMocks();
        mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
        mockPrismaService.holiday.findUnique.mockResolvedValue(null);
      }
    });
  });
});
