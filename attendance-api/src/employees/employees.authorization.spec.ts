import { Test, TestingModule } from '@nestjs/testing';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { ForbiddenException } from '@nestjs/common';

describe('Employees Authorization & Ownership', () => {
  let controller: EmployeesController;
  let service: EmployeesService;
  let rolesGuard: RolesGuard;
  let reflector: Reflector;

  const mockEmployeeId1 = '11111111-1111-1111-1111-111111111111';
  const mockEmployeeId2 = '22222222-2222-2222-2222-222222222222';
  const mockUserId1 = 'aaaa1111-1111-1111-1111-111111111111';
  const mockUserId2 = 'bbbb2222-2222-2222-2222-222222222222';

  const mockEmployeesService = {
    findAll: jest.fn().mockResolvedValue({ data: [], total: 0 }),
    findOne: jest.fn().mockImplementation((id: string) => Promise.resolve({ id, firstName: 'John' })),
    getHistory: jest.fn().mockImplementation((id: string) => Promise.resolve({ employee: { id }, data: [], total: 0 })),
    findEmployeeByUserId: jest.fn().mockImplementation((userId: string) => {
      if (userId === mockUserId1) {
        return Promise.resolve({ id: mockEmployeeId1, userId: mockUserId1, firstName: 'Employee 1' });
      }
      if (userId === mockUserId2) {
        return Promise.resolve({ id: mockEmployeeId2, userId: mockUserId2, firstName: 'Employee 2' });
      }
      return Promise.resolve(null);
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeesController],
      providers: [
        { provide: EmployeesService, useValue: mockEmployeesService },
        Reflector,
        RolesGuard,
      ],
    }).compile();

    controller = module.get<EmployeesController>(EmployeesController);
    service = module.get<EmployeesService>(EmployeesService);
    rolesGuard = module.get<RolesGuard>(RolesGuard);
    reflector = module.get<Reflector>(Reflector);
    jest.clearAllMocks();
  });

  describe('1. ADMIN can access all employee and history records', () => {
    it('allows ADMIN to access any employee profile by ID', async () => {
      const req = { user: { id: 'admin-uuid', role: UserRole.ADMIN } };
      const res = await controller.findOne(mockEmployeeId1, req);
      expect(res).toBeDefined();
      expect(service.findOne).toHaveBeenCalledWith(mockEmployeeId1);
    });

    it('allows ADMIN to access any employee history by ID', async () => {
      const req = { user: { id: 'admin-uuid', role: UserRole.ADMIN } };
      const res = await controller.getHistory(mockEmployeeId1, req);
      expect(res).toBeDefined();
      expect(service.getHistory).toHaveBeenCalledWith(mockEmployeeId1, undefined, undefined);
    });
  });

  describe('2. HR can access all employee and history records', () => {
    it('allows HR to access any employee profile by ID', async () => {
      const req = { user: { id: 'hr-uuid', role: UserRole.HR } };
      const res = await controller.findOne(mockEmployeeId2, req);
      expect(res).toBeDefined();
      expect(service.findOne).toHaveBeenCalledWith(mockEmployeeId2);
    });

    it('allows HR to access any employee history by ID', async () => {
      const req = { user: { id: 'hr-uuid', role: UserRole.HR } };
      const res = await controller.getHistory(mockEmployeeId2, req);
      expect(res).toBeDefined();
      expect(service.getHistory).toHaveBeenCalledWith(mockEmployeeId2, undefined, undefined);
    });
  });

  describe('3. EMPLOYEE can access own profile and history', () => {
    it('allows EMPLOYEE to access own profile via /employees/me', async () => {
      const req = { user: { id: mockUserId1, role: UserRole.EMPLOYEE } };
      const res = await controller.getMyProfile(req);
      expect(res).toEqual(expect.objectContaining({ id: mockEmployeeId1 }));
    });

    it('allows EMPLOYEE to access own history via /employees/me/history', async () => {
      const req = { user: { id: mockUserId1, role: UserRole.EMPLOYEE } };
      const res = await controller.getMyHistory(req);
      expect(res).toBeDefined();
      expect(service.getHistory).toHaveBeenCalledWith(mockEmployeeId1, undefined, undefined);
    });

    it('allows EMPLOYEE to access own record by passing own employee ID', async () => {
      const req = { user: { id: mockUserId1, role: UserRole.EMPLOYEE } };
      const res = await controller.findOne(mockEmployeeId1, req);
      expect(res).toBeDefined();
      expect(service.findOne).toHaveBeenCalledWith(mockEmployeeId1);
    });
  });

  describe('4. EMPLOYEE cannot access another employee profile or history', () => {
    it('throws ForbiddenException if EMPLOYEE tries to access another employee ID', async () => {
      const req = { user: { id: mockUserId1, role: UserRole.EMPLOYEE } };
      await expect(controller.findOne(mockEmployeeId2, req)).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException if EMPLOYEE tries to access another employee history', async () => {
      const req = { user: { id: mockUserId1, role: UserRole.EMPLOYEE } };
      await expect(controller.getHistory(mockEmployeeId2, req)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('5 & 6. RolesGuard verifies role restrictions & rejection of wrong roles', () => {
    function createMockContext(user: any, handlerRoles?: UserRole[]) {
      return {
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user }),
        }),
      } as any;
    }

    it('returns false (403 Forbidden) when user has wrong role', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN, UserRole.HR]);
      const context = createMockContext({ id: mockUserId1, role: UserRole.EMPLOYEE });
      const canActivate = rolesGuard.canActivate(context);
      expect(canActivate).toBe(false);
    });

    it('returns true when user has matching role (HR)', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN, UserRole.HR]);
      const context = createMockContext({ id: 'hr-user', role: UserRole.HR });
      const canActivate = rolesGuard.canActivate(context);
      expect(canActivate).toBe(true);
    });

    it('returns true when user is ADMIN regardless of specific role requirement', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.HR]);
      const context = createMockContext({ id: 'admin-user', role: UserRole.ADMIN });
      const canActivate = rolesGuard.canActivate(context);
      expect(canActivate).toBe(true);
    });

    it('returns false when unauthenticated user has no role/user object', () => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN, UserRole.HR]);
      const context = createMockContext(undefined);
      const canActivate = rolesGuard.canActivate(context);
      expect(canActivate).toBe(false);
    });
  });
});
