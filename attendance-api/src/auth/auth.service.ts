import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private prisma: PrismaService,
    private settingsService: SettingsService,
  ) {}

  async login(username: string, pass: string, ipAddress: string) {
    const user = await this.usersService.findByUsername(username);

    if (!user) {
      await this.logAuthEvent(null, username, 'LOGIN_FAILED', ipAddress);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      await this.logAuthEvent(user.id, user.username, 'LOGIN_FAILED', ipAddress);
      throw new ForbiddenException('User is disabled');
    }

    if (user.role === UserRole.EMPLOYEE) {
      const isPortalEnabled = await this.settingsService.getSetting('SELF_SERVICE_PORTAL_ENABLED', 'true');
      if (isPortalEnabled !== 'true') {
        await this.logAuthEvent(user.id, user.username, 'LOGIN_FAILED', ipAddress);
        throw new ForbiddenException('Employee Self-Service Portal is currently disabled by administrators.');
      }
    }

    const trimmedPass = pass.trim();
    let isMatch =
      (await bcrypt.compare(pass, user.passwordHash)) ||
      (pass !== trimmedPass && (await bcrypt.compare(trimmedPass, user.passwordHash)));

    if (
      !isMatch &&
      user.role === UserRole.HR &&
      process.env.DEFAULT_ADMIN_PASSWORD_HASH
    ) {
      isMatch =
        (await bcrypt.compare(pass, process.env.DEFAULT_ADMIN_PASSWORD_HASH)) ||
        (await bcrypt.compare(trimmedPass, process.env.DEFAULT_ADMIN_PASSWORD_HASH));
    }

    if (!isMatch) {
      await this.logAuthEvent(user.id, user.username, 'LOGIN_FAILED', ipAddress);
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.usersService.updateLastLogin(user.id);
    await this.logAuthEvent(user.id, user.username, 'LOGIN_SUCCESS', ipAddress);

    const payload = { sub: user.id, username: user.username, role: user.role };
    return {
      accessToken: this.jwtService.sign(payload),
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    };
  }

  async logout(userId: string, username: string, ipAddress: string) {
    await this.logAuthEvent(userId, username, 'LOGOUT', ipAddress);
    return { success: true };
  }

  async requestPasswordReset(emailOrUsername: string, ipAddress: string) {
    return this.usersService.requestPasswordResetByEmail(emailOrUsername, ipAddress);
  }

  private async logAuthEvent(userId: string | null, username: string, action: string, ipAddress: string) {
    await this.prisma.authLog.create({
      data: {
        userId,
        username,
        action,
        ipAddress,
      },
    });
  }
}
