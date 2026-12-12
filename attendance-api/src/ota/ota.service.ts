import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class OtaService {
  private readonly logger = new Logger(OtaService.name);
  private readonly firmwareDir = path.join(process.cwd(), 'uploads', 'firmware');

  constructor(private prisma: PrismaService) {
    if (!fs.existsSync(this.firmwareDir)) {
      fs.mkdirSync(this.firmwareDir, { recursive: true });
    }
  }

  async uploadFirmware(file: any, version: string) {
    const filePath = path.join(this.firmwareDir, 'firmware.bin');
    
    // Save the file
    fs.writeFileSync(filePath, file.buffer);
    
    // Update system setting for latest version
    await this.prisma.systemSetting.upsert({
      where: { key: 'LATEST_FIRMWARE_VERSION' },
      update: { value: version },
      create: { key: 'LATEST_FIRMWARE_VERSION', value: version }
    });

    this.logger.log(`New firmware v${version} uploaded successfully.`);
    return { success: true, version };
  }

  async getLatestFirmwareInfo() {
    const setting = await this.prisma.systemSetting.findUnique({
      where: { key: 'LATEST_FIRMWARE_VERSION' }
    });
    return {
      version: setting ? setting.value : '0.0.0',
      exists: fs.existsSync(path.join(this.firmwareDir, 'firmware.bin'))
    };
  }

  getFirmwarePath() {
    const filePath = path.join(this.firmwareDir, 'firmware.bin');
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Firmware file not found');
    }
    return filePath;
  }
}
