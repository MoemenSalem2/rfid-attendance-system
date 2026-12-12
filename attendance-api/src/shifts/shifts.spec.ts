import { Test, TestingModule } from '@nestjs/testing';
import { ShiftsService } from './shifts.service';
import { ShiftsController } from './shifts.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShiftDto, UpdateShiftDto } from './dto';
import { ValidationPipe, BadRequestException, NotFoundException } from '@nestjs/common';
import { ShiftType } from '@prisma/client';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../auth/guards/roles.guard';

describe('Shifts Module Unit Tests', () => {
  let service: ShiftsService;
  let controller: ShiftsController;
  let validationPipe: ValidationPipe;

  const mockShiftId = '11111111-1111-1111-1111-111111111111';

  const mockPrisma = {
    shift: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ShiftsController],
      providers: [
        ShiftsService,
        { provide: PrismaService, useValue: mockPrisma },
        Reflector,
        RolesGuard,
      ],
    }).compile();

    service = module.get<ShiftsService>(ShiftsService);
    controller = module.get<ShiftsController>(ShiftsController);
    validationPipe = new ValidationPipe({ whitelist: true, transform: true });
    jest.clearAllMocks();
  });

  describe('ValidationPipe with CreateShiftDto', () => {
    it('accepts valid shift data with 08:00, 17:00, 23:59', async () => {
      const input = {
        name: 'Standard Day Shift',
        type: ShiftType.FIXED,
        startTime: '08:00',
        endTime: '17:00',
        lateGracePeriodMinutes: 5,
        earlyLeaveGracePeriodMinutes: 15,
        maxLateMinutes: 120,
        overtimeThresholdMinutes: 30,
        breakDurationMinutes: 60,
        automaticCheckoutTime: '23:59',
      };

      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: CreateShiftDto,
      });

      expect(result).toBeDefined();
      expect(result.name).toBe('Standard Day Shift');
      expect(result.type).toBe(ShiftType.FIXED);
      expect(result.startTime).toBe('08:00');
      expect(result.endTime).toBe('17:00');
      expect(result.automaticCheckoutTime).toBe('23:59');
    });

    it('accepts valid 08:15 and split shift times', async () => {
      const input = {
        name: 'Split Shift',
        type: ShiftType.SPLIT,
        startTime: '08:15',
        endTime: '12:00',
        splitStartTime: '14:00',
        splitEndTime: '18:15',
      };

      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: CreateShiftDto,
      });

      expect(result.startTime).toBe('08:15');
      expect(result.splitEndTime).toBe('18:15');
    });

    it('preserves legitimate shift fields and strips unknown fields under whitelist: true', async () => {
      const input = {
        name: 'Morning Shift',
        type: ShiftType.FIXED,
        startTime: '08:00',
        endTime: '16:00',
        unauthorizedField: 'malicious_input',
        hackerProperty: 999,
      };

      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: CreateShiftDto,
      });

      expect(result.name).toBe('Morning Shift');
      expect(result.startTime).toBe('08:00');
      expect((result as any).unauthorizedField).toBeUndefined();
      expect((result as any).hackerProperty).toBeUndefined();
    });

    it('rejects missing required fields (empty object)', async () => {
      await expect(
        validationPipe.transform({}, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects missing name', async () => {
      const input = {
        type: ShiftType.FIXED,
        startTime: '09:00',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects empty name string', async () => {
      const input = {
        name: '',
        type: ShiftType.FIXED,
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects name exceeding 100 characters', async () => {
      const input = {
        name: 'A'.repeat(101),
        type: ShiftType.FIXED,
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects missing ShiftType', async () => {
      const input = {
        name: 'Morning Shift',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects invalid ShiftType', async () => {
      const input = {
        name: 'Morning Shift',
        type: 'INVALID_SHIFT_TYPE',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects 8:00 (missing leading zero in hour)', async () => {
      const input = {
        name: 'Morning Shift',
        type: ShiftType.FIXED,
        startTime: '8:00',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects 25:00 (hour exceeds 23)', async () => {
      const input = {
        name: 'Night Shift',
        type: ShiftType.FIXED,
        startTime: '25:00',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects 12:99 (minute exceeds 59)', async () => {
      const input = {
        name: 'Day Shift',
        type: ShiftType.FIXED,
        endTime: '12:99',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects abcde (non-numeric time string)', async () => {
      const input = {
        name: 'Day Shift',
        type: ShiftType.FIXED,
        startTime: 'abcde',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects negative numeric minute values', async () => {
      const input = {
        name: 'Standard Shift',
        type: ShiftType.FIXED,
        lateGracePeriodMinutes: -5,
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects non-integer minute values', async () => {
      const input = {
        name: 'Standard Shift',
        type: ShiftType.FIXED,
        lateGracePeriodMinutes: 5.5,
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('ValidationPipe with UpdateShiftDto (Partial updates)', () => {
    it('accepts valid partial updates (single field)', async () => {
      const input = { startTime: '08:30' };
      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: UpdateShiftDto,
      });
      expect(result.startTime).toBe('08:30');
    });

    it('accepts valid partial update with 23:59', async () => {
      const input = { automaticCheckoutTime: '23:59' };
      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: UpdateShiftDto,
      });
      expect(result.automaticCheckoutTime).toBe('23:59');
    });

    it('rejects invalid HH:mm in partial update (25:00)', async () => {
      const input = { endTime: '25:00' };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: UpdateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects invalid ShiftType in partial update', async () => {
      const input = { type: 'INVALID_TYPE' };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: UpdateShiftDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('strips non-whitelisted properties in partial updates', async () => {
      const input = {
        name: 'Updated Shift Name',
        extraGarbage: 'should_be_stripped',
      };
      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: UpdateShiftDto,
      });
      expect(result.name).toBe('Updated Shift Name');
      expect((result as any).extraGarbage).toBeUndefined();
    });
  });

  describe('ShiftsService Unit Tests', () => {
    it('creates shift record via Prisma', async () => {
      const dto: CreateShiftDto = {
        name: 'Regular Shift',
        type: ShiftType.FIXED,
        startTime: '09:00',
        endTime: '17:00',
      };
      mockPrisma.shift.create.mockResolvedValue({ id: mockShiftId, ...dto });

      const result = await service.create(dto);
      expect(result.id).toBe(mockShiftId);
      expect(mockPrisma.shift.create).toHaveBeenCalledWith({ data: dto });
    });

    it('finds all shifts ordered by createdAt desc', async () => {
      mockPrisma.shift.findMany.mockResolvedValue([{ id: mockShiftId, name: 'Shift 1' }]);

      const result = await service.findAll();
      expect(result).toHaveLength(1);
      expect(mockPrisma.shift.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
    });

    it('finds one shift by ID', async () => {
      mockPrisma.shift.findUnique.mockResolvedValue({ id: mockShiftId, name: 'Shift 1' });

      const result = await service.findOne(mockShiftId);
      expect(result.id).toBe(mockShiftId);
    });

    it('throws NotFoundException when findOne does not find shift', async () => {
      mockPrisma.shift.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });

    it('updates shift after confirming existence', async () => {
      mockPrisma.shift.findUnique.mockResolvedValue({ id: mockShiftId, name: 'Old Name' });
      mockPrisma.shift.update.mockResolvedValue({ id: mockShiftId, name: 'New Name' });

      const result = await service.update(mockShiftId, { name: 'New Name' });
      expect(result.name).toBe('New Name');
      expect(mockPrisma.shift.update).toHaveBeenCalledWith({
        where: { id: mockShiftId },
        data: { name: 'New Name' },
      });
    });

    it('throws NotFoundException when updating non-existent shift', async () => {
      mockPrisma.shift.findUnique.mockResolvedValue(null);

      await expect(service.update('non-existent-id', { name: 'New Name' })).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.shift.update).not.toHaveBeenCalled();
    });

    it('removes shift after confirming existence', async () => {
      mockPrisma.shift.findUnique.mockResolvedValue({ id: mockShiftId });
      mockPrisma.shift.delete.mockResolvedValue({ id: mockShiftId });

      const result = await service.remove(mockShiftId);
      expect(result.id).toBe(mockShiftId);
      expect(mockPrisma.shift.delete).toHaveBeenCalledWith({
        where: { id: mockShiftId },
      });
    });

    it('throws NotFoundException when removing non-existent shift', async () => {
      mockPrisma.shift.findUnique.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
      expect(mockPrisma.shift.delete).not.toHaveBeenCalled();
    });
  });

  describe('ShiftsController Unit Tests', () => {
    it('delegates create to service', async () => {
      const dto: CreateShiftDto = { name: 'Test Shift', type: ShiftType.FIXED };
      jest.spyOn(service, 'create').mockResolvedValue({ id: mockShiftId, ...dto } as any);

      const result = await controller.create(dto);
      expect(result).toBeDefined();
      expect(service.create).toHaveBeenCalledWith(dto);
    });

    it('delegates findAll to service', async () => {
      jest.spyOn(service, 'findAll').mockResolvedValue([]);
      const result = await controller.findAll();
      expect(result).toEqual([]);
      expect(service.findAll).toHaveBeenCalled();
    });

    it('delegates findOne to service', async () => {
      jest.spyOn(service, 'findOne').mockResolvedValue({ id: mockShiftId } as any);
      const result = await controller.findOne(mockShiftId);
      expect(result.id).toBe(mockShiftId);
      expect(service.findOne).toHaveBeenCalledWith(mockShiftId);
    });

    it('delegates update to service', async () => {
      const dto: UpdateShiftDto = { name: 'Updated' };
      jest.spyOn(service, 'update').mockResolvedValue({ id: mockShiftId, ...dto } as any);
      const result = await controller.update(mockShiftId, dto);
      expect(result.name).toBe('Updated');
      expect(service.update).toHaveBeenCalledWith(mockShiftId, dto);
    });

    it('delegates remove to service', async () => {
      jest.spyOn(service, 'remove').mockResolvedValue({ id: mockShiftId } as any);
      const result = await controller.remove(mockShiftId);
      expect(result.id).toBe(mockShiftId);
      expect(service.remove).toHaveBeenCalledWith(mockShiftId);
    });
  });
});
