import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DeviceStatus } from '@prisma/client';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];

    if (!apiKey) {
      throw new UnauthorizedException({ success: false, message: 'Missing API Key' });
    }

    const device = await this.prisma.device.findUnique({
      where: { apiKey },
    });

    if (!device) {
      throw new UnauthorizedException({ success: false, message: 'Unauthorized device' });
    }

    if (device.status !== DeviceStatus.ACTIVE) {
      throw new UnauthorizedException({ success: false, message: 'Device is not active' });
    }

    // Attach device to request for later use
    request.device = device;

    return true;
  }
}
