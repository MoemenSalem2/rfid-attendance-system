import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController - Cookie Security', () => {
  let controller: AuthController;

  const mockAuthService = {
    login: jest.fn(),
    logout: jest.fn(),
  };

  const originalEnv = process.env;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('sets secure: true on cookie when NODE_ENV is production', async () => {
    process.env.NODE_ENV = 'production';

    mockAuthService.login.mockResolvedValue({
      accessToken: 'test-token',
      user: { id: 'u1', username: 'admin', role: 'ADMIN' },
    });

    const mockRes = {
      cookie: jest.fn(),
    } as any;

    const mockReq = { ip: '127.0.0.1' };

    await controller.login(mockReq, mockRes, { username: 'admin', password: 'password' });

    expect(mockRes.cookie).toHaveBeenCalledWith(
      'jwt',
      'test-token',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      })
    );
  });

  it('sets secure: false on cookie when NODE_ENV is development', async () => {
    process.env.NODE_ENV = 'development';

    mockAuthService.login.mockResolvedValue({
      accessToken: 'test-token',
      user: { id: 'u1', username: 'admin', role: 'ADMIN' },
    });

    const mockRes = {
      cookie: jest.fn(),
    } as any;

    const mockReq = { ip: '127.0.0.1' };

    await controller.login(mockReq, mockRes, { username: 'admin', password: 'password' });

    expect(mockRes.cookie).toHaveBeenCalledWith(
      'jwt',
      'test-token',
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
      })
    );
  });

  it('clears cookie with secure: true on logout when NODE_ENV is production', async () => {
    process.env.NODE_ENV = 'production';

    mockAuthService.logout.mockResolvedValue({ success: true });

    const mockRes = {
      clearCookie: jest.fn(),
    } as any;

    const mockReq = {
      ip: '127.0.0.1',
      user: { id: 'u1', username: 'admin' },
    };

    await controller.logout(mockReq, mockRes);

    expect(mockRes.clearCookie).toHaveBeenCalledWith(
      'jwt',
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      })
    );
  });
});
