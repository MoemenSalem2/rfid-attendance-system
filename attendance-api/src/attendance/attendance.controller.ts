import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { ManualAttendanceDto } from './dto/manual-attendance.dto';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiTags, ApiSecurity, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiTags('Attendance')
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post()
  @ApiSecurity('X-API-KEY')
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Device attendance scan' })
  async create(@Req() req: any, @Body() createAttendanceDto: CreateAttendanceDto) {
    const device = req.device;
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    return await this.attendanceService.createAttendance(device, createAttendanceDto, ipAddress);
  }

  @Post('manual')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Create a manual attendance entry' })
  async manual(@Req() req: any, @Body() dto: ManualAttendanceDto) {
    const userId = req.user.id;
    return await this.attendanceService.createManualAttendance(userId, dto);
  }

  @Post('auto-checkout')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Trigger automatic checkout for open records from yesterday' })
  async triggerAutoCheckout() {
    return await this.attendanceService.runAutoCheckout();
  }
}
