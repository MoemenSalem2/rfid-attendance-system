import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getSetting(key: string, defaultValue: string = ''): Promise<string> {
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (!setting) {
      return defaultValue;
    }
    return setting.value;
  }

  async setSetting(key: string, value: string) {
    return this.prisma.systemSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  async getAllSettings() {
    const settings = await this.prisma.systemSetting.findMany();
    return settings.map(s =>
      s.key === 'USOS_CONSUMER_SECRET' && s.value ? { ...s, value: '********' } : s
    );
  }

  async getHolidays() {
    return this.prisma.holiday.findMany({
      orderBy: { date: 'asc' },
    });
  }

  async addHoliday(dateStr: string, name: string) {
    const parts = dateStr.split('-');
    if (parts.length !== 3) {
      throw new BadRequestException('Invalid date format. Expected YYYY-MM-DD');
    }
    const utcDate = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
    if (isNaN(utcDate.getTime())) {
      throw new BadRequestException('Invalid date');
    }
    return this.prisma.holiday.upsert({
      where: { date: utcDate },
      update: { name },
      create: { date: utcDate, name },
    });
  }

  async removeHoliday(id: string) {
    const existing = await this.prisma.holiday.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Holiday not found');
    return this.prisma.holiday.delete({ where: { id } });
  }
}
