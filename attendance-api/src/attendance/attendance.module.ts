import { Module } from '@nestjs/common';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { PrismaModule } from '../prisma/prisma.module';
import { DevicesModule } from '../devices/devices.module';
import { AttendanceGateway } from './attendance.gateway';

@Module({
  imports: [PrismaModule, DevicesModule],
  controllers: [AttendanceController],
  providers: [AttendanceService, AttendanceGateway],
})
export class AttendanceModule {}
