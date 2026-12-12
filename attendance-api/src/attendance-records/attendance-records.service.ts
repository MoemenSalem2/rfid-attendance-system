import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AttendanceStatus } from '@prisma/client';
import { formatInTimeZone } from 'date-fns-tz';

@Injectable()
export class AttendanceRecordsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { employeeId?: string; department?: string; date?: string; fromDate?: string; toDate?: string; status?: AttendanceStatus; page: number; pageSize: number }) {
    const where: any = {};
    if (filters.employeeId) where.employeeId = filters.employeeId;
    if (filters.status) where.status = filters.status;
    if (filters.department) {
      where.employee = {
        department: { contains: filters.department, mode: 'insensitive' },
      };
    }
    
    if (filters.date) {
      const dateParts = filters.date.split('-');
      where.attendanceDate = new Date(Date.UTC(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2])));
    } else if (filters.fromDate || filters.toDate) {
      where.attendanceDate = {};
      if (filters.fromDate) {
        const d = filters.fromDate.split('-');
        where.attendanceDate.gte = new Date(Date.UTC(parseInt(d[0]), parseInt(d[1]) - 1, parseInt(d[2])));
      }
      if (filters.toDate) {
        const d = filters.toDate.split('-');
        where.attendanceDate.lte = new Date(Date.UTC(parseInt(d[0]), parseInt(d[1]) - 1, parseInt(d[2])));
      }
    }

    const [items, total] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where,
        include: {
          employee: {
            select: { firstName: true, lastName: true, employeeNumber: true, department: true }
          }
        },
        orderBy: { attendanceDate: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      this.prisma.attendanceRecord.count({ where }),
    ]);

    return {
      items,
      total,
      page: filters.page,
      pageSize: filters.pageSize,
    };
  }

  async getTodaySummary() {
    const now = new Date();
    const dateString = formatInTimeZone(now, 'Europe/Warsaw', 'yyyy-MM-dd');
    const dateParts = dateString.split('-');
    const todayMidnightUTC = new Date(Date.UTC(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2])));

    const recordsToday = await this.prisma.attendanceRecord.findMany({
      where: { attendanceDate: todayMidnightUTC },
    });

    const activeEmployees = await this.prisma.employee.count({
      where: { isActive: true }
    });

    const presentToday = recordsToday.length;
    const lateToday = recordsToday.filter(r => r.status === AttendanceStatus.LATE).length;
    const absentToday = activeEmployees - presentToday;

    return {
      presentToday,
      lateToday,
      absentToday,
      date: dateString,
    };
  }

  async findEmployeeByUserId(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
    });
    if (!employee) {
      throw new NotFoundException('No employee record linked to this account.');
    }
    return employee;
  }

  async findByEmployee(employeeId: string) {
    return this.prisma.attendanceRecord.findMany({
      where: { employeeId },
      orderBy: { attendanceDate: 'desc' },
    });
  }

  async findMyAttendance(userId: string) {
    const employee = await this.findEmployeeByUserId(userId);
    return this.findByEmployee(employee.id);
  }
}
