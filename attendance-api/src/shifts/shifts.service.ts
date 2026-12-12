import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShiftDto, UpdateShiftDto } from './dto';

export { CreateShiftDto, UpdateShiftDto };

@Injectable()
export class ShiftsService {
  constructor(private prisma: PrismaService) {}

  create(createShiftDto: CreateShiftDto) {
    return this.prisma.shift.create({
      data: createShiftDto,
    });
  }

  findAll() {
    return this.prisma.shift.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const shift = await this.prisma.shift.findUnique({
      where: { id },
      include: { _count: { select: { employees: true } } },
    });
    if (!shift) throw new NotFoundException('Shift not found');
    return shift;
  }

  async update(id: string, updateShiftDto: UpdateShiftDto) {
    await this.findOne(id);
    return this.prisma.shift.update({
      where: { id },
      data: updateShiftDto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.shift.delete({
      where: { id },
    });
  }
}
