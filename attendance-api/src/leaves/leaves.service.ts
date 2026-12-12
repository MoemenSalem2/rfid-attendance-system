import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LeaveRequestStatus, LeaveRequestType, UserRole } from '@prisma/client';
import { CreateLeaveDto, UpdateLeaveStatusDto } from './dto';

export { CreateLeaveDto, UpdateLeaveStatusDto };

@Injectable()
export class LeavesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, userRole: UserRole, dto: CreateLeaveDto) {
    let targetEmployeeId = dto.employeeId;

    if (userRole === UserRole.EMPLOYEE) {
      // Find the employee linked to this user
      const employee = await this.prisma.employee.findUnique({
        where: { userId },
      });
      if (!employee) {
        throw new BadRequestException('Your account is not linked to an employee profile.');
      }
      // If employee specifies another employee ID, reject to prevent IDOR
      if (dto.employeeId && dto.employeeId !== employee.id) {
        throw new ForbiddenException('You cannot submit leave requests for other employees.');
      }
      targetEmployeeId = employee.id;
    } else {
      if (!targetEmployeeId) {
        throw new BadRequestException('Employee ID is required for admins/HR.');
      }
      const employeeExists = await this.prisma.employee.findUnique({
        where: { id: targetEmployeeId },
      });
      if (!employeeExists) {
        throw new NotFoundException('Employee not found');
      }
    }

    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Invalid date format provided.');
    }
    if (start > end) {
      throw new BadRequestException('Start date must be before or equal to end date.');
    }

    return this.prisma.leaveRequest.create({
      data: {
        employeeId: targetEmployeeId,
        type: dto.type,
        startDate: start,
        endDate: end,
        reason: dto.reason,
      },
      include: { employee: true },
    });
  }

  async findAll(userId: string, userRole: UserRole, skip?: number, take?: number) {
    let where = {};

    if (userRole === UserRole.EMPLOYEE) {
      const employee = await this.prisma.employee.findUnique({
        where: { userId },
      });
      if (!employee) {
        return { data: [], total: 0 };
      }
      where = { employeeId: employee.id };
    }

    const [data, total] = await Promise.all([
      this.prisma.leaveRequest.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { employee: true },
      }),
      this.prisma.leaveRequest.count({ where }),
    ]);

    return { data, total };
  }

  async updateStatus(id: string, reviewerUserId: string, dto: UpdateLeaveStatusDto) {
    if (!dto || !dto.status) {
      throw new BadRequestException('Status is required');
    }

    const leave = await this.prisma.leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new NotFoundException('Leave request not found');

    if (dto.status === LeaveRequestStatus.PENDING) {
      throw new BadRequestException('Cannot transition leave request status back to PENDING.');
    }

    if (leave.status === dto.status) {
      throw new BadRequestException(`Leave request is already ${dto.status.toLowerCase()}.`);
    }

    return this.prisma.leaveRequest.update({
      where: { id },
      data: {
        status: dto.status,
        reviewedBy: reviewerUserId,
        reviewedAt: new Date(),
      },
      include: { employee: true },
    });
  }
}
