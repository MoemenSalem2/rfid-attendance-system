import { Controller, Get, Post, Body, Patch, Param, ParseUUIDPipe, Query, UseGuards, Req } from '@nestjs/common';
import { LeavesService } from './leaves.service';
import { CreateLeaveDto, UpdateLeaveStatusDto } from './dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('leaves')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leaves')
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a leave request' })
  create(@Req() req: any, @Body() createLeaveDto: CreateLeaveDto) {
    return this.leavesService.create(req.user.id, req.user.role, createLeaveDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get leave requests (Employees see own, Admins see all)' })
  findAll(
    @Req() req: any,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    return this.leavesService.findAll(
      req.user.id,
      req.user.role,
      skip ? parseInt(skip, 10) : undefined,
      take ? parseInt(take, 10) : undefined,
    );
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Approve or reject a leave request' })
  updateStatus(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeaveStatusDto,
  ) {
    return this.leavesService.updateStatus(id, req.user.id, dto);
  }
}
