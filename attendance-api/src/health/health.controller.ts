import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BootstrapService } from '../auth/bootstrap.service';

@Controller('health')
export class HealthController {
  constructor(
    private prisma: PrismaService,
    private bootstrapService: BootstrapService
  ) {}

  @Get('liveness')
  liveness() {
    return {
      status: 'alive',
      version: '1.0.0',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Get(['', 'readiness'])
  async readiness() {
    let database = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch (e) {
      throw new ServiceUnavailableException('Database is not ready');
    }

    if (!this.bootstrapService.isReady) {
      throw new ServiceUnavailableException('System is bootstrapping');
    }

    return {
      status: 'ready',
      database,
      version: '1.0.0',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }
}
