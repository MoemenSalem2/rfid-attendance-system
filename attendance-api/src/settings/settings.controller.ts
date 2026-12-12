import { Controller, Get, Post, Delete, Body, UseGuards, Req, Param, ForbiddenException, ParseUUIDPipe } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateSettingDto {
  @IsString()
  @IsNotEmpty()
  value: string;
}

export class CreateHolidayDto {
  @IsString()
  @IsNotEmpty()
  date: string;

  @IsString()
  @IsNotEmpty()
  name: string;
}

const PUBLIC_READABLE_KEYS = new Set(['SELF_SERVICE_PORTAL_ENABLED', 'app_name', 'LATEST_FIRMWARE_VERSION', 'USOS_LAST_SYNC_AT']);

@ApiTags('settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Get all system settings' })
  getAllSettings() {
    return this.settingsService.getAllSettings();
  }

  @Get('holidays/list')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'List configured public/university holidays' })
  getHolidays() {
    return this.settingsService.getHolidays();
  }

  @Post('holidays')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Add or update a university holiday' })
  addHoliday(@Body() dto: CreateHolidayDto) {
    return this.settingsService.addHoliday(dto.date, dto.name);
  }

  @Delete('holidays/:id')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Remove a university holiday' })
  removeHoliday(@Param('id', ParseUUIDPipe) id: string) {
    return this.settingsService.removeHoliday(id);
  }

  @Get(':key')
  @ApiOperation({ summary: 'Get a specific system setting' })
  async getSetting(@Param('key') key: string, @Req() req: any) {
    const role: UserRole | undefined = req.user?.role;
    if (!PUBLIC_READABLE_KEYS.has(key) && role !== UserRole.ADMIN && role !== UserRole.HR) {
      throw new ForbiddenException('You are not authorized to read this system setting.');
    }
    const val = await this.settingsService.getSetting(key, key === 'SELF_SERVICE_PORTAL_ENABLED' ? 'true' : '');
    if (key === 'USOS_CONSUMER_SECRET' && val) {
      return '********';
    }
    return val;
  }

  @Post(':key')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a specific system setting (Admin only)' })
  updateSetting(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    if (key === 'USOS_CONSUMER_SECRET' && dto.value === '********') {
      return { key, skipped: true };
    }
    return this.settingsService.setSetting(key, dto.value);
  }
}
