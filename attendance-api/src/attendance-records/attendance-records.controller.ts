import {
  Controller,
  Get,
  Query,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { AttendanceRecordsService } from './attendance-records.service';
import { AttendanceStatus, UserRole } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('attendance-records')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance-records')
export class AttendanceRecordsController {
  constructor(private readonly attendanceRecordsService: AttendanceRecordsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get all attendance records' })
  findAll(
    @Query('employeeId') employeeId?: string,
    @Query('department') department?: string,
    @Query('date') date?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
    @Query('status') status?: AttendanceStatus,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 10;
    return this.attendanceRecordsService.findAll({ employeeId, department, date, fromDate, toDate, status, page: pageNum, pageSize: pageSizeNum });
  }

  @Get('today')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get attendance summary for today' })
  getTodaySummary() {
    return this.attendanceRecordsService.getTodaySummary();
  }

  @Get('me')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'Get full attendance history for the currently logged-in employee' })
  findMyAttendance(@Req() req: any) {
    return this.attendanceRecordsService.findMyAttendance(req.user.id);
  }

  @Get(':employeeId')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'Get full attendance history for an employee' })
  async findByEmployee(@Param('employeeId', ParseUUIDPipe) employeeId: string, @Req() req: any) {
    if (req.user.role === UserRole.EMPLOYEE) {
      const myEmployee = await this.attendanceRecordsService.findEmployeeByUserId(req.user.id);
      if (myEmployee.id !== employeeId) {
        throw new ForbiddenException('You are not authorized to view another employee\'s attendance records.');
      }
    }
    return this.attendanceRecordsService.findByEmployee(employeeId);
  }
}
