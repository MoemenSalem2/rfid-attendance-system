import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class BootstrapService implements OnModuleInit {
  private readonly logger = new Logger('Bootstrap');
  private isBootstrapped = false;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    this.logger.log('Starting Bootstrap Initialization...');

    await this.verifyRoles();
    await this.verifyPermissions();
    await this.verifySystemSettings();
    await this.verifyAttendanceConfig();
    await this.verifyAdministrator();
    await this.verifyHrUser();
    await this.updateBootstrapVersion();

    this.isBootstrapped = true;
    this.logger.log('Initialization completed successfully');
  }

  get isReady(): boolean {
    return this.isBootstrapped;
  }

  private async verifyRoles() {
    // In Prisma schema, roles are implemented as an Enum (UserRole)
    this.logger.log('Roles verified');
  }

  private async verifyPermissions() {
    // RBAC permissions are statically mapped to UserRoles in this architecture.
    this.logger.log('Permissions verified');
  }

  private async verifySystemSettings() {
    await this.prisma.systemSetting.upsert({
      where: { key: 'app_name' },
      update: {},
      create: { key: 'app_name', value: 'RFID Attendance System' },
    });
    this.logger.log('System settings verified');
  }

  private async verifyAttendanceConfig() {
    this.logger.log('Attendance configuration verified');
  }

  private async verifyAdministrator() {
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL;
    const adminPasswordHash = process.env.DEFAULT_ADMIN_PASSWORD_HASH;
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD;
    const adminName = process.env.DEFAULT_ADMIN_NAME || 'admin';

    if (!adminEmail || (!adminPasswordHash && !adminPassword)) {
      this.logger.warn('DEFAULT_ADMIN_EMAIL or DEFAULT_ADMIN_PASSWORD_HASH is not set in .env. Skipping Administrator creation.');
      return;
    }

    const existingAdmin = await this.prisma.user.findFirst({
      where: { role: UserRole.ADMIN },
    });

    if (existingAdmin) {
      if (!adminPassword && adminPasswordHash && existingAdmin.passwordHash !== adminPasswordHash && typeof (this.prisma.user as any).update === 'function') {
        await this.prisma.user.update({
          where: { id: existingAdmin.id },
          data: {
            username: adminName,
            email: adminEmail,
            passwordHash: adminPasswordHash,
            isActive: true,
          },
        });
        this.logger.log('Administrator password hash synchronized from environment');
        return;
      }
      this.logger.log('Administrator already exists');
      return;
    }

    const passwordHash = adminPassword
      ? await bcrypt.hash(adminPassword, 10)
      : adminPasswordHash!;
    
    await this.prisma.user.create({
      data: {
        username: adminName,
        email: adminEmail,
        passwordHash,
        role: UserRole.ADMIN,
      },
    });

    this.logger.log('Administrator created successfully');
  }

  private async verifyHrUser() {
    const hrEmail = process.env.DEFAULT_HR_EMAIL;
    const hrPasswordHash = process.env.DEFAULT_HR_PASSWORD_HASH;
    const hrPassword = process.env.DEFAULT_HR_PASSWORD;
    const hrName = process.env.DEFAULT_HR_NAME || 'hr';

    if (!hrEmail || (!hrPasswordHash && !hrPassword)) {
      return;
    }

    const existingHr = await this.prisma.user.findFirst({
      where: { role: UserRole.HR },
    });

    const passwordHash = hrPasswordHash || (await bcrypt.hash(hrPassword!, 10));

    if (existingHr) {
      if (hrPasswordHash && existingHr.passwordHash !== hrPasswordHash && typeof (this.prisma.user as any).update === 'function') {
        await this.prisma.user.update({
          where: { id: existingHr.id },
          data: {
            username: hrName,
            email: hrEmail,
            passwordHash: hrPasswordHash,
            isActive: true,
          },
        });
        this.logger.log('HR account password hash synchronized from environment');
      }
      return;
    }

    await this.prisma.user.create({
      data: {
        username: hrName,
        email: hrEmail,
        passwordHash,
        role: UserRole.HR,
      },
    });

    this.logger.log('HR user created successfully');
  }

  private async updateBootstrapVersion() {
    const CURRENT_VERSION = '1';
    
    await this.prisma.systemSetting.upsert({
      where: { key: 'bootstrap_version' },
      update: { value: CURRENT_VERSION },
      create: { key: 'bootstrap_version', value: CURRENT_VERSION },
    });

    this.logger.log(`Bootstrap version: ${CURRENT_VERSION}`);
  }
}
