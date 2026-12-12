import { Test, TestingModule } from '@nestjs/testing';
import { LeavesService } from './leaves.service';
import { LeavesController } from './leaves.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveDto, UpdateLeaveStatusDto } from './dto';
import { ValidationPipe, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { LeaveRequestStatus, LeaveRequestType, UserRole } from '@prisma/client';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../auth/guards/roles.guard';

describe('Leaves Module Unit Tests', () => {
  let service: LeavesService;
  let controller: LeavesController;
  let validationPipe: ValidationPipe;

  const mockEmployeeId1 = '11111111-1111-1111-1111-111111111111';
  const mockEmployeeId2 = '22222222-2222-2222-2222-222222222222';
  const mockUserId1 = 'aaaa1111-1111-1111-1111-111111111111';
  const mockAdminId = 'dddd4444-4444-4444-4444-444444444444';
  const mockLeaveId = 'bbbb2222-2222-2222-2222-222222222222';

  const mockPrisma = {
    employee: {
      findUnique: jest.fn(),
    },
    leaveRequest: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LeavesController],
      providers: [
        LeavesService,
        { provide: PrismaService, useValue: mockPrisma },
        Reflector,
        RolesGuard,
      ],
    }).compile();

    service = module.get<LeavesService>(LeavesService);
    controller = module.get<LeavesController>(LeavesController);
    validationPipe = new ValidationPipe({ whitelist: true, transform: true });
    jest.clearAllMocks();
  });

  describe('ValidationPipe with CreateLeaveDto & UpdateLeaveStatusDto', () => {
    it('accepts valid CreateLeaveDto input and preserves decorated properties', async () => {
      const input = {
        type: LeaveRequestType.VACATION,
        startDate: '2026-09-10',
        endDate: '2026-09-15',
        reason: 'Annual vacation',
      };
      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: CreateLeaveDto,
      });
      expect(result).toBeDefined();
      expect(result.type).toBe(LeaveRequestType.VACATION);
      expect(result.startDate).toBe('2026-09-10');
      expect(result.endDate).toBe('2026-09-15');
      expect(result.reason).toBe('Annual vacation');
    });

    it('strips non-whitelisted/undecorated properties while preserving valid DTO fields', async () => {
      const input = {
        type: LeaveRequestType.REMOTE_WORK,
        startDate: '2026-09-10',
        endDate: '2026-09-12',
        reason: 'Remote working days',
        hackerProperty: 'should_be_stripped',
        maliciousPayload: 12345,
      };
      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: CreateLeaveDto,
      });
      expect((result as any).hackerProperty).toBeUndefined();
      expect((result as any).maliciousPayload).toBeUndefined();
      expect(result.type).toBe(LeaveRequestType.REMOTE_WORK);
    });

    it('throws BadRequestException (400) when required leave fields are missing', async () => {
      await expect(
        validationPipe.transform({}, { type: 'body', metatype: CreateLeaveDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException (400) when dates are invalid', async () => {
      const input = {
        type: LeaveRequestType.SICK_LEAVE,
        startDate: 'not-a-date',
        endDate: 'also-not-a-date',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateLeaveDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException (400) when leave type is not a valid enum value', async () => {
      const input = {
        type: 'INVALID_TYPE',
        startDate: '2026-09-10',
        endDate: '2026-09-15',
      };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: CreateLeaveDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('accepts valid UpdateLeaveStatusDto with APPROVED or REJECTED', async () => {
      const input = { status: LeaveRequestStatus.APPROVED };
      const result = await validationPipe.transform(input, {
        type: 'body',
        metatype: UpdateLeaveStatusDto,
      });
      expect(result.status).toBe(LeaveRequestStatus.APPROVED);
    });

    it('throws BadRequestException (400) when status is missing in UpdateLeaveStatusDto', async () => {
      await expect(
        validationPipe.transform({}, { type: 'body', metatype: UpdateLeaveStatusDto }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException (400) when status is not a valid LeaveRequestStatus enum', async () => {
      const input = { status: 'INVALID_STATUS' };
      await expect(
        validationPipe.transform(input, { type: 'body', metatype: UpdateLeaveStatusDto }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('LeavesService.create', () => {
    it('successfully creates a leave request for self-service employee', async () => {
      mockPrisma.employee.findUnique.mockResolvedValue({ id: mockEmployeeId1, userId: mockUserId1 });
      mockPrisma.leaveRequest.create.mockResolvedValue({
        id: mockLeaveId,
        employeeId: mockEmployeeId1,
        type: LeaveRequestType.VACATION,
        startDate: new Date('2026-09-10'),
        endDate: new Date('2026-09-15'),
        reason: 'Rest',
        status: LeaveRequestStatus.PENDING,
      });

      const dto: CreateLeaveDto = {
        type: LeaveRequestType.VACATION,
        startDate: '2026-09-10',
        endDate: '2026-09-15',
        reason: 'Rest',
      };

      const result = await service.create(mockUserId1, UserRole.EMPLOYEE, dto);
      expect(result).toBeDefined();
      expect(mockPrisma.leaveRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            employeeId: mockEmployeeId1,
            type: LeaveRequestType.VACATION,
            reason: 'Rest',
          }),
        }),
      );
    });

    it('prevents IDOR: throws ForbiddenException if employee attempts to create leave for another employee ID', async () => {
      mockPrisma.employee.findUnique.mockResolvedValue({ id: mockEmployeeId1, userId: mockUserId1 });

      const dto: CreateLeaveDto = {
        employeeId: mockEmployeeId2, // Attempting to submit for employee 2
        type: LeaveRequestType.VACATION,
        startDate: '2026-09-10',
        endDate: '2026-09-15',
      };

      await expect(service.create(mockUserId1, UserRole.EMPLOYEE, dto)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPrisma.leaveRequest.create).not.toHaveBeenCalled();
    });

    it('throws BadRequestException if employee account has no linked employee profile', async () => {
      mockPrisma.employee.findUnique.mockResolvedValue(null);

      const dto: CreateLeaveDto = {
        type: LeaveRequestType.VACATION,
        startDate: '2026-09-10',
        endDate: '2026-09-15',
      };

      await expect(service.create(mockUserId1, UserRole.EMPLOYEE, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('requires employeeId when ADMIN or HR submits a leave request', async () => {
      const dto: CreateLeaveDto = {
        type: LeaveRequestType.BUSINESS_TRIP,
        startDate: '2026-09-10',
        endDate: '2026-09-12',
      };

      await expect(service.create(mockAdminId, UserRole.ADMIN, dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws NotFoundException if target employee for ADMIN/HR submission does not exist', async () => {
      mockPrisma.employee.findUnique.mockResolvedValue(null);

      const dto: CreateLeaveDto = {
        employeeId: 'non-existent-uuid',
        type: LeaveRequestType.BUSINESS_TRIP,
        startDate: '2026-09-10',
        endDate: '2026-09-12',
      };

      await expect(service.create(mockAdminId, UserRole.ADMIN, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('allows ADMIN to submit leave for valid target employee', async () => {
      mockPrisma.employee.findUnique.mockResolvedValue({ id: mockEmployeeId1 });
      mockPrisma.leaveRequest.create.mockResolvedValue({
        id: mockLeaveId,
        employeeId: mockEmployeeId1,
        type: LeaveRequestType.BUSINESS_TRIP,
      });

      const dto: CreateLeaveDto = {
        employeeId: mockEmployeeId1,
        type: LeaveRequestType.BUSINESS_TRIP,
        startDate: '2026-09-10',
        endDate: '2026-09-12',
      };

      const res = await service.create(mockAdminId, UserRole.ADMIN, dto);
      expect(res).toBeDefined();
      expect(mockPrisma.leaveRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ employeeId: mockEmployeeId1 }),
        }),
      );
    });

    it('throws BadRequestException if startDate is after endDate', async () => {
      mockPrisma.employee.findUnique.mockResolvedValue({ id: mockEmployeeId1, userId: mockUserId1 });

      const dto: CreateLeaveDto = {
        type: LeaveRequestType.VACATION,
        startDate: '2026-09-20',
        endDate: '2026-09-10', // End date is before start date
      };

      await expect(service.create(mockUserId1, UserRole.EMPLOYEE, dto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('LeavesService.updateStatus', () => {
    it('successfully transitions status from PENDING to APPROVED and records reviewer metadata', async () => {
      mockPrisma.leaveRequest.findUnique.mockResolvedValue({
        id: mockLeaveId,
        status: LeaveRequestStatus.PENDING,
        reviewedBy: null,
        reviewedAt: null,
      });
      mockPrisma.leaveRequest.update.mockResolvedValue({
        id: mockLeaveId,
        status: LeaveRequestStatus.APPROVED,
        reviewedBy: mockAdminId,
        reviewedAt: new Date(),
      });

      const dto: UpdateLeaveStatusDto = { status: LeaveRequestStatus.APPROVED };
      const result = await service.updateStatus(mockLeaveId, mockAdminId, dto);

      expect(result.status).toBe(LeaveRequestStatus.APPROVED);
      expect(mockPrisma.leaveRequest.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: mockLeaveId },
          data: expect.objectContaining({
            status: LeaveRequestStatus.APPROVED,
            reviewedBy: mockAdminId,
            reviewedAt: expect.any(Date),
          }),
        }),
      );
    });

    it('successfully transitions status from PENDING to REJECTED', async () => {
      mockPrisma.leaveRequest.findUnique.mockResolvedValue({
        id: mockLeaveId,
        status: LeaveRequestStatus.PENDING,
      });
      mockPrisma.leaveRequest.update.mockResolvedValue({
        id: mockLeaveId,
        status: LeaveRequestStatus.REJECTED,
        reviewedBy: mockAdminId,
      });

      const dto: UpdateLeaveStatusDto = { status: LeaveRequestStatus.REJECTED };
      const result = await service.updateStatus(mockLeaveId, mockAdminId, dto);
      expect(result.status).toBe(LeaveRequestStatus.REJECTED);
    });

    it('throws BadRequestException if status is missing or undefined', async () => {
      await expect(service.updateStatus(mockLeaveId, mockAdminId, {} as any)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.leaveRequest.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException if leave request does not exist', async () => {
      mockPrisma.leaveRequest.findUnique.mockResolvedValue(null);

      const dto: UpdateLeaveStatusDto = { status: LeaveRequestStatus.APPROVED };
      await expect(service.updateStatus('non-existent-id', mockAdminId, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws BadRequestException when attempting to set status back to PENDING', async () => {
      mockPrisma.leaveRequest.findUnique.mockResolvedValue({
        id: mockLeaveId,
        status: LeaveRequestStatus.APPROVED,
      });

      const dto: UpdateLeaveStatusDto = { status: LeaveRequestStatus.PENDING };
      await expect(service.updateStatus(mockLeaveId, mockAdminId, dto)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.leaveRequest.update).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when requested status is identical to current status (prevents lying approval trail)', async () => {
      mockPrisma.leaveRequest.findUnique.mockResolvedValue({
        id: mockLeaveId,
        status: LeaveRequestStatus.APPROVED,
      });

      const dto: UpdateLeaveStatusDto = { status: LeaveRequestStatus.APPROVED };
      await expect(service.updateStatus(mockLeaveId, mockAdminId, dto)).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.leaveRequest.update).not.toHaveBeenCalled();
    });
  });

  describe('LeavesController routing and handler integration', () => {
    it('calls service.create with authenticated user context', async () => {
      const spy = jest.spyOn(service, 'create').mockResolvedValue({ id: mockLeaveId } as any);
      const req = { user: { id: mockUserId1, role: UserRole.EMPLOYEE } };
      const dto: CreateLeaveDto = {
        type: LeaveRequestType.VACATION,
        startDate: '2026-09-10',
        endDate: '2026-09-15',
      };

      await controller.create(req, dto);
      expect(spy).toHaveBeenCalledWith(mockUserId1, UserRole.EMPLOYEE, dto);
    });

    it('calls service.updateStatus with reviewer context and leave id', async () => {
      const spy = jest.spyOn(service, 'updateStatus').mockResolvedValue({ id: mockLeaveId } as any);
      const req = { user: { id: mockAdminId, role: UserRole.ADMIN } };
      const dto: UpdateLeaveStatusDto = { status: LeaveRequestStatus.APPROVED };

      await controller.updateStatus(req, mockLeaveId, dto);
      expect(spy).toHaveBeenCalledWith(mockLeaveId, mockAdminId, dto);
    });
  });
});
