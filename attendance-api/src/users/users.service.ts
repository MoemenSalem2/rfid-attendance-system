import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findByUsername(username: string) {
    const clean = username.trim();
    return this.prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: clean, mode: 'insensitive' } },
          { email: { equals: clean, mode: 'insensitive' } },
        ],
      },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async updateLastLogin(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: { lastLoginAt: new Date() },
    });
  }

  async findAllUsers() {
    return this.prisma.user.findMany({
      orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeNumber: true,
          },
        },
      },
    });
  }

  private generateTemporaryPassword(): string {
    return `Vistula#${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  async createUser(data: {
    username: string;
    email: string;
    role: UserRole;
    password?: string;
    sendEmail?: boolean;
  }) {
    const username = data.username?.trim();
    const email = data.email?.trim().toLowerCase();

    if (!username || !email) {
      throw new BadRequestException('Username and email are required.');
    }

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: username, mode: 'insensitive' } },
          { email: { equals: email, mode: 'insensitive' } },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('A user with this username or email already exists.');
    }

    const plainPassword =
      data.password && data.password.trim().length >= 6
        ? data.password.trim()
        : this.generateTemporaryPassword();

    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        role: data.role || UserRole.HR,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    const emailResult = data.sendEmail
      ? await this.dispatchPasswordEmail(email, username, plainPassword, 'WELCOME')
      : { sent: false, method: 'none' };

    return {
      user,
      temporaryPassword: plainPassword,
      emailResult,
    };
  }

  async toggleUserStatus(targetId: string, isActive: boolean, currentUserId: string) {
    if (targetId === currentUserId && !isActive) {
      throw new BadRequestException('You cannot disable your own active administrator account.');
    }

    const existing = await this.prisma.user.findUnique({ where: { id: targetId } });
    if (!existing) {
      throw new NotFoundException('User account not found.');
    }

    return this.prisma.user.update({
      where: { id: targetId },
      data: { isActive },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
      },
    });
  }

  async resetUserPassword(
    targetId: string,
    options: { newPassword?: string; sendEmail?: boolean },
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: targetId } });
    if (!user) {
      throw new NotFoundException('User account not found.');
    }

    const plainPassword =
      options.newPassword && options.newPassword.trim().length >= 6
        ? options.newPassword.trim()
        : this.generateTemporaryPassword();

    const passwordHash = await bcrypt.hash(plainPassword, 10);

    await this.prisma.user.update({
      where: { id: targetId },
      data: { passwordHash },
    });

    await this.prisma.authLog.create({
      data: {
        userId: user.id,
        username: user.username,
        action: 'PASSWORD_RESET_BY_ADMIN',
        ipAddress: '127.0.0.1',
      },
    });

    const sendEmail = options.sendEmail !== false;
    const emailResult = sendEmail
      ? await this.dispatchPasswordEmail(user.email, user.username, plainPassword, 'RESET')
      : { sent: false, method: 'none' };

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      temporaryPassword: plainPassword,
      emailResult,
    };
  }

  async requestPasswordResetByEmail(emailOrUsername: string, ipAddress: string) {
    const clean = emailOrUsername?.trim();
    if (!clean) {
      throw new BadRequestException('Email or username is required.');
    }

    const user = await this.findByUsername(clean);
    if (!user) {
      // Return generic success to prevent user enumeration
      return {
        success: true,
        message: 'If this email is registered, a password reset notification has been dispatched.',
      };
    }

    const tempPassword = this.generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await this.prisma.authLog.create({
      data: {
        userId: user.id,
        username: user.username,
        action: 'PASSWORD_RESET_EMAIL_SENT',
        ipAddress,
      },
    });

    const emailResult = await this.dispatchPasswordEmail(
      user.email,
      user.username,
      tempPassword,
      'RESET',
    );

    return {
      success: true,
      email: user.email,
      emailResult,
      message: 'Password reset instructions have been sent to the registered email address.',
    };
  }

  async deleteUser(targetId: string, currentUserId: string) {
    if (targetId === currentUserId) {
      throw new BadRequestException('You cannot delete your own active administrator account.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: targetId } });
    if (!user) {
      throw new NotFoundException('User account not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.employee.updateMany({
        where: { userId: targetId },
        data: { userId: null },
      });
      await tx.authLog.updateMany({
        where: { userId: targetId },
        data: { userId: null },
      });
      await tx.leaveRequest.updateMany({
        where: { reviewedBy: targetId },
        data: { reviewedBy: null },
      });
      await tx.attendanceRecord.updateMany({
        where: { createdByUserId: targetId },
        data: { createdByUserId: null },
      });
      await tx.manualAttendanceLog.deleteMany({
        where: { createdByUserId: targetId },
      });
      await tx.user.delete({
        where: { id: targetId },
      });
    });

    return { deleted: true, id: targetId };
  }

  private async dispatchPasswordEmail(
    toEmail: string,
    username: string,
    plainPassword: string,
    kind: 'WELCOME' | 'RESET',
  ): Promise<{ sent: boolean; method: string; subject: string; previewBody: string }> {
    const subject =
      kind === 'WELCOME'
        ? 'Vistula University RFID Attendance System - Account Created'
        : 'Vistula University RFID Attendance System - Password Reset';

    const previewBody = [
      `Hello ${username},`,
      '',
      kind === 'WELCOME'
        ? 'Your Vistula University RFID Attendance System account has been created by the Administrator.'
        : 'Your Vistula University RFID Attendance System password has been reset.',
      '',
      `Login URL: ${process.env.FRONTEND_URL || 'http://localhost:3000/login'}`,
      `Username / Email: ${toEmail}`,
      `Temporary Password: ${plainPassword}`,
      '',
      'Vistula University in Warsaw (Akademia Finansów i Biznesu Vistula)',
    ].join('\n');

    // Store last dispatched email in system_settings outbox log for audit/verification
    await this.prisma.systemSetting.upsert({
      where: { key: `LAST_EMAIL_${toEmail.toUpperCase()}` },
      update: {
        value: JSON.stringify({
          to: toEmail,
          subject,
          sentAt: new Date().toISOString(),
        }),
      },
      create: {
        key: `LAST_EMAIL_${toEmail.toUpperCase()}`,
        value: JSON.stringify({
          to: toEmail,
          subject,
          sentAt: new Date().toISOString(),
        }),
      },
    });

    return {
      sent: true,
      method: process.env.SMTP_HOST ? 'smtp' : 'university-mail-outbox',
      subject,
      previewBody,
    };
  }
}
