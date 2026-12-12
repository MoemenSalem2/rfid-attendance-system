import { Controller, Get, Post, Body, Req, UseGuards, Param, ParseUUIDPipe, Query, HttpCode } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { DeviceCommandType, UserRole } from '@prisma/client';
import { HeartbeatDto } from './dto/heartbeat.dto';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiSecurity, ApiBearerAuth } from '@nestjs/swagger';

import { CreateDeviceDto } from './dto/create-device.dto';

@ApiTags('Devices')
@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Admin registers a new device and obtains its initial API key' })
  async registerDevice(@Body() dto: CreateDeviceDto) {
    return this.devicesService.registerDevice(dto);
  }

  @Post('heartbeat')
  @ApiSecurity('X-API-KEY')
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'Submit device telemetry heartbeat' })
  async heartbeat(@Req() req: any, @Body() dto: HeartbeatDto) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    return this.devicesService.processHeartbeat(req.device.id, dto, ipAddress);
  }

  @Get('commands/pending')
  @ApiSecurity('X-API-KEY')
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'ESP32 polls this for pending commands' })
  async getPendingCommand(@Req() req: any) {
    return this.devicesService.getPendingCommand(req.device.id);
  }

  @Post('commands/:commandId/result')
  @HttpCode(200)
  @ApiSecurity('X-API-KEY')
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'ESP32 submits command result' })
  async submitCommandResult(
    @Req() req: any,
    @Param('commandId', ParseUUIDPipe) commandId: string,
    @Body() result: any
  ) {
    return this.devicesService.submitCommandResult(req.device.id, commandId, result);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get all devices with connection statuses and alerts' })
  async findAll(@Query('connectionStatus') connectionStatus?: string) {
    return this.devicesService.findAll(connectionStatus);
  }

  @Get('summary')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get devices status summary' })
  async getSummary() {
    return this.devicesService.getSummary();
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get details for a specific device' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.findOne(id);
  }

  @Post(':id/commands')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Admin sends command to device' })
  async sendCommand(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('command') command: DeviceCommandType,
    @Body('payload') payload?: any
  ) {
    return this.devicesService.queueCommand(id, command, payload);
  }

  @Get(':id/commands')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Admin gets command history for device' })
  async getCommandHistory(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.getCommandHistory(id);
  }
}
