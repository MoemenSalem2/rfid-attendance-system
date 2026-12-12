import {
  Controller,
  Post,
  Get,
  UseInterceptors,
  UploadedFile,
  Body,
  Res,
  UseGuards,
  Headers,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OtaService } from './ota.service';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiSecurity, ApiConsumes } from '@nestjs/swagger';
import { Response } from 'express';
import * as fs from 'fs';

@ApiTags('OTA')
@Controller('ota')
export class OtaController {
  constructor(private readonly otaService: OtaService) {}

  @Post('upload')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Upload new firmware binary (Admin only)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
      },
      fileFilter: (req: any, file: any, callback: any) => {
        if (!file?.originalname?.match(/\.(bin)$/i)) {
          return callback(
            new BadRequestException('Only .bin firmware binary files are accepted'),
            false
          );
        }
        callback(null, true);
      },
    })
  )
  async uploadFirmware(
    @UploadedFile() file: any,
    @Body('version') version: string
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Firmware binary file is required');
    }
    if (!version || typeof version !== 'string' || !version.trim()) {
      throw new BadRequestException('Valid firmware version is required');
    }
    return this.otaService.uploadFirmware(file, version.trim());
  }

  @Get('info')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Get current firmware version info' })
  async getInfo() {
    return this.otaService.getLatestFirmwareInfo();
  }

  @Get('download')
  @ApiSecurity('X-API-KEY')
  @UseGuards(ApiKeyGuard)
  @ApiOperation({ summary: 'ESP32 downloads firmware binary via API Key' })
  async downloadFirmware(@Res() res: Response, @Headers('x-esp8266-version') deviceVersion?: string) {
    const info = await this.otaService.getLatestFirmwareInfo();

    if (!info.exists) {
      return res.status(404).send('No firmware available');
    }

    const filePath = this.otaService.getFirmwarePath();
    const stat = fs.statSync(filePath);

    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': stat.size,
      'Content-Disposition': `attachment; filename="firmware_v${info.version}.bin"`,
    });

    const readStream = fs.createReadStream(filePath);
    readStream.pipe(res);
  }
}
