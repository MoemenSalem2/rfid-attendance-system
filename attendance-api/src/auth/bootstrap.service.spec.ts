import { Test, TestingModule } from '@nestjs/testing';
import { BootstrapService } from './bootstrap.service';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

describe('BootstrapService - Administrator Provisioning & Idempotency', () => {
  let service: BootstrapService;

  const mockPrismaService = {
    user: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    systemSetting: {
      upsert: jest.fn(),
    },
  };

  const originalEnv = process.env;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BootstrapService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<BootstrapService>(BootstrapService);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should skip administrator creation if DEFAULT_ADMIN_EMAIL or DEFAULT_ADMIN_PASSWORD is not set', async () => {
    delete process.env.DEFAULT_ADMIN_EMAIL;
    delete process.env.DEFAULT_ADMIN_PASSWORD;
    delete process.env.DEFAULT_ADMIN_PASSWORD_HASH;

    await (service as any).verifyAdministrator();

    expect(mockPrismaService.user.findFirst).not.toHaveBeenCalled();
    expect(mockPrismaService.user.create).not.toHaveBeenCalled();
  });

  it('should create initial administrator on a clean deployment', async () => {
    process.env.DEFAULT_ADMIN_EMAIL = 'admin@university.edu';
    process.env.DEFAULT_ADMIN_PASSWORD = 'SuperSecurePassword123!';
    process.env.DEFAULT_ADMIN_NAME = 'sysadmin';

    // No existing admin
    mockPrismaService.user.findFirst.mockResolvedValue(null);
    mockPrismaService.user.create.mockResolvedValue({
      id: 'admin-uuid',
      username: 'sysadmin',
      email: 'admin@university.edu',
      role: UserRole.ADMIN,
    });

    await (service as any).verifyAdministrator();

    expect(mockPrismaService.user.findFirst).toHaveBeenCalledWith({
      where: { role: UserRole.ADMIN },
    });
    expect(mockPrismaService.user.create).toHaveBeenCalledTimes(1);

    const createCallArgs = mockPrismaService.user.create.mock.calls[0][0];
    expect(createCallArgs.data.username).toBe('sysadmin');
    expect(createCallArgs.data.email).toBe('admin@university.edu');
    expect(createCallArgs.data.role).toBe(UserRole.ADMIN);
    // Password must be hashed, not plaintext
    expect(createCallArgs.data.passwordHash).not.toBe('SuperSecurePassword123!');
    const isMatch = await bcrypt.compare('SuperSecurePassword123!', createCallArgs.data.passwordHash);
    expect(isMatch).toBe(true);
  });

  it('should be idempotent: skip administrator creation if an administrator already exists', async () => {
    process.env.DEFAULT_ADMIN_EMAIL = 'admin@university.edu';
    process.env.DEFAULT_ADMIN_PASSWORD = 'SuperSecurePassword123!';

    // Existing admin found
    mockPrismaService.user.findFirst.mockResolvedValue({
      id: 'existing-admin-uuid',
      username: 'admin',
      email: 'admin@university.edu',
      role: UserRole.ADMIN,
    });

    await (service as any).verifyAdministrator();

    expect(mockPrismaService.user.findFirst).toHaveBeenCalledWith({
      where: { role: UserRole.ADMIN },
    });
    expect(mockPrismaService.user.create).not.toHaveBeenCalled();
  });
});
