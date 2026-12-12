import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { EmployeesService } from './employees.service';
import { DeviceEnrollDto } from './dto/device-enroll.dto';

@ApiTags('employees')
@Controller('employees')
export class EmployeesDeviceController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post('device-enroll')
  @UseGuards(ApiKeyGuard)
  @ApiHeader({ name: 'X-API-KEY', description: 'Device API Key', required: true })
  @ApiOperation({ summary: 'Capture an RFID card scan from an edge device for employee enrollment and optional USOS lookup' })
  deviceEnroll(@Req() req: any, @Body() dto: DeviceEnrollDto) {
    return this.employeesService.deviceEnroll(req.device, dto);
  }
}
