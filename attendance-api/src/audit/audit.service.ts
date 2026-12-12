import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RejectedReason } from '@prisma/client';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async getRejectedScans(filters: { reason?: RejectedReason; rfidUid?: string; fromDate?: string; toDate?: string; page: number; pageSize: number }) {
    const where: any = {};

    if (filters.reason) {
      where.reason = filters.reason;
    }
    if (filters.rfidUid) {
      where.rfidUid = filters.rfidUid;
    }
    if (filters.fromDate || filters.toDate) {
      where.eventTimestamp = {};
      if (filters.fromDate) where.eventTimestamp.gte = new Date(filters.fromDate);
      if (filters.toDate) where.eventTimestamp.lte = new Date(filters.toDate);
    }

    const [items, total] = await Promise.all([
      this.prisma.rejectedAttendanceEvent.findMany({
        where,
        orderBy: { eventTimestamp: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      this.prisma.rejectedAttendanceEvent.count({ where }),
    ]);

    return {
      items,
      total,
      page: filters.page,
      pageSize: filters.pageSize,
    };
  }
}
