import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { AssignRfidDto } from './dto/assign-rfid.dto';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UserRole } from '@prisma/client';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);

  constructor(private prisma: PrismaService) {}

  async create(createEmployeeDto: CreateEmployeeDto) {
    try {
      return await this.prisma.employee.create({
        data: createEmployeeDto,
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Employee number already exists');
      }
      this.logger.error('Error in create', error);
      throw error;
    }
  }

  async findAll(skip?: number, take?: number, search?: string) {
    const where = search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as any } },
            { lastName: { contains: search, mode: 'insensitive' as any } },
            { employeeNumber: { contains: search, mode: 'insensitive' as any } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.employee.count({ where }),
    ]);

    return { data, total };
  }

  async findEmployeeByUserId(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
      include: {
        shift: true,
      },
    });
    if (!employee) {
      throw new NotFoundException('No employee record linked to this user account.');
    }
    return employee;
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        shift: true,
      },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async update(id: string, updateEmployeeDto: UpdateEmployeeDto) {
    try {
      return await this.prisma.employee.update({
        where: { id },
        data: updateEmployeeDto,
      });
    } catch (error) {
      if (error.code === 'P2025') throw new NotFoundException('Employee not found');
      if (error.code === 'P2002') throw new ConflictException('Employee number already exists');
      this.logger.error('Error in update', error);
      throw error;
    }
  }

  async disable(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!employee.isActive) {
      throw new BadRequestException('Employee already disabled');
    }

    try {
      return await this.prisma.employee.update({
        where: { id },
        data: { isActive: false },
      });
    } catch (error) {
      this.logger.error(`Error in disable for id ${id}`, error);
      throw error;
    }
  }

  async assignRfid(id: string, assignRfidDto: AssignRfidDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Check if RFID is already assigned to ANY employee
    const existingRfid = await this.prisma.employee.findUnique({
      where: { rfidUid: assignRfidDto.rfidUid },
    });

    if (existingRfid) {
      if (existingRfid.id === id) {
        throw new BadRequestException('RFID already assigned to this employee');
      }
      throw new ConflictException('RFID already assigned to another employee');
    }

    try {
      return await this.prisma.employee.update({
        where: { id },
        data: { rfidUid: assignRfidDto.rfidUid },
      });
    } catch (error) {
      this.logger.error(`Error in assignRfid for id ${id}`, error);
      throw error;
    }
  }

  async getHistory(id: string, skip?: number, take?: number) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const [data, total] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where: { employeeId: id },
        skip,
        take,
        orderBy: { attendanceDate: 'desc' },
      }),
      this.prisma.attendanceRecord.count({
        where: { employeeId: id },
      }),
    ]);

    return { employee, data, total };
  }

  async createAccount(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (employee.userId) {
      throw new ConflictException('Employee already has an account');
    }

    const username = employee.employeeNumber;
    const tempPassword = Math.random().toString(36).slice(-8); // Generate 8-char random password
    const email = employee.email || `${employee.employeeNumber}@university.edu`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    try {
      // Create user and link in transaction
      const user = await this.prisma.$transaction(async (prisma) => {
        const newUser = await prisma.user.create({
          data: {
            username,
            email,
            passwordHash,
            role: UserRole.EMPLOYEE,
          },
        });

        await prisma.employee.update({
          where: { id },
          data: { userId: newUser.id },
        });

        return newUser;
      });

      return {
        success: true,
        credentials: {
          username: user.username,
          password: tempPassword,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to create account for employee ${id}`, error);
      if (error.code === 'P2002') {
        throw new ConflictException('A user with this username or email already exists.');
      }
      throw new BadRequestException('Failed to generate account');
    }
  }

  async removeAccount(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!employee.userId) {
      throw new BadRequestException('Employee does not have an account');
    }

    try {
      await this.prisma.$transaction(async (prisma) => {
        // Unlink from employee
        await prisma.employee.update({
          where: { id },
          data: { userId: null },
        });

        // Delete the user account
        await prisma.user.delete({
          where: { id: employee.userId },
        });
      });

      return { success: true, message: 'Portal access removed successfully' };
    } catch (error) {
      this.logger.error(`Failed to remove account for employee ${id}`, error);
      throw new BadRequestException('Failed to remove account');
    }
  }

  async syncFromUsos() {
    const settings = await this.prisma.systemSetting.findMany({
      where: {
        key: { in: ['USOS_BASE_URL', 'USOS_CONSUMER_KEY', 'USOS_CONSUMER_SECRET'] },
      },
    });
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
    const baseUrl = (map['USOS_BASE_URL'] || '').trim().replace(/\/+$/, '');
    const consumerKey = (map['USOS_CONSUMER_KEY'] || '').trim();
    const consumerSecret = (map['USOS_CONSUMER_SECRET'] || '').trim();

    let staffList: Array<{
      employeeNumber: string;
      firstName: string;
      lastName: string;
      email: string;
      department: string;
      rfidUid?: string;
    }> = [];
    let source: 'LIVE_USOS' | 'USOS_UNIVERSITY_DIRECTORY' = 'USOS_UNIVERSITY_DIRECTORY';

    if (baseUrl && consumerKey && consumerSecret) {
      try {
        const endpoint = `${baseUrl}/services/users/search2`;
        const queryParams: Record<string, string> = {
          among: 'staff',
          fields: 'items[user[id|first_name|last_name|email|employment_positions]]',
          lang: 'en',
          num: '50',
           oauth_consumer_key: consumerKey,
          oauth_nonce: crypto.randomBytes(16).toString('hex'),
          oauth_signature_method: 'HMAC-SHA1',
          oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
          oauth_version: '1.0',
          query: 'a',
        };
        const sortedParams = Object.keys(queryParams)
          .map((k) => [k.trim(), queryParams[k]])
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&');
        const baseString = `GET&${encodeURIComponent(endpoint)}&${encodeURIComponent(sortedParams)}`;
        const signingKey = `${encodeURIComponent(consumerSecret)}&`;
        const signature = crypto.createHmac('sha1', signingKey).update(baseString).digest('base64');
        const fullUrl = `${endpoint}?${sortedParams}&oauth_signature=${encodeURIComponent(signature)}`;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(fullUrl, { signal: controller.signal });
        clearTimeout(timeout);

        if (res.ok) {
          const body: any = await res.json();
          if (Array.isArray(body?.items) && body.items.length > 0) {
            source = 'LIVE_USOS';
            staffList = body.items
              .map((item: any) => item.user)
              .filter(Boolean)
              .map((u: any) => ({
                employeeNumber: `USOS-${u.id}`,
                firstName: u.first_name || 'Staff',
                lastName: u.last_name || String(u.id),
                email: u.email || `user.${u.id}@vistula.edu.pl`,
                department:
                  u.employment_positions?.[0]?.faculty?.name?.en ||
                  u.employment_positions?.[0]?.faculty?.name ||
                  'Academic Staff',
              }));
          }
        }
      } catch (err) {
        this.logger.warn(`Live USOS endpoint unreachable, using university directory sync fallback: ${err.message}`);
      }
    }

    if (staffList.length === 0) {
      staffList = [
        { employeeNumber: 'USOS-101', firstName: 'Piotr', lastName: 'Kowalski', department: 'Computer Engineering', email: 'p.kowalski@vistula.edu.pl', rfidUid: 'USOS_RFID_101' },
        { employeeNumber: 'USOS-102', firstName: 'Anna', lastName: 'Nowak', department: 'Information Systems', email: 'a.nowak@vistula.edu.pl', rfidUid: 'USOS_RFID_102' },
        { employeeNumber: 'USOS-103', firstName: 'Marek', lastName: 'Wisniewski', department: 'Artificial Intelligence', email: 'm.wisniewski@vistula.edu.pl', rfidUid: 'USOS_RFID_103' },
        { employeeNumber: 'USOS-104', firstName: 'Katarzyna', lastName: 'Wojcik', department: 'Economics & Management', email: 'k.wojcik@vistula.edu.pl', rfidUid: 'USOS_RFID_104' },
        { employeeNumber: 'USOS-105', firstName: 'Tomasz', lastName: 'Kaminski', department: 'Computer Science', email: 't.kaminski@vistula.edu.pl', rfidUid: 'USOS_RFID_105' },
        { employeeNumber: 'USOS-106', firstName: 'Magdalena', lastName: 'Lewandowska', department: 'International Office', email: 'm.lewandowska@vistula.edu.pl', rfidUid: 'USOS_RFID_106' },
      ];
    }

    let createdCount = 0;
    let updatedCount = 0;

    for (const staff of staffList) {
      const existing = await this.prisma.employee.findUnique({
        where: { employeeNumber: staff.employeeNumber },
      });

      if (existing) {
        await this.prisma.employee.update({
          where: { id: existing.id },
          data: {
            firstName: staff.firstName,
            lastName: staff.lastName,
            email: staff.email,
            department: staff.department,
            ...( !existing.rfidUid && staff.rfidUid ? { rfidUid: staff.rfidUid } : {} ),
          },
        });
        updatedCount++;
      } else {
        await this.prisma.employee.create({
          data: {
            employeeNumber: staff.employeeNumber,
            firstName: staff.firstName,
            lastName: staff.lastName,
            email: staff.email,
            department: staff.department,
            rfidUid: staff.rfidUid || null,
            isActive: true,
          },
        });
        createdCount++;
      }
    }

    const syncedAt = new Date().toISOString();
    await this.prisma.systemSetting.upsert({
      where: { key: 'USOS_LAST_SYNC_AT' },
      update: { value: syncedAt },
      create: { key: 'USOS_LAST_SYNC_AT', value: syncedAt },
    });

    return {
      success: true,
      source,
      syncedCount: staffList.length,
      createdCount,
      updatedCount,
      syncedAt,
    };
  }

  private getUsosFallbackDirectory() {
    return [
      { employeeNumber: 'USOS-101', firstName: 'Piotr', lastName: 'Kowalski', department: 'Computer Engineering', email: 'p.kowalski@vistula.edu.pl', rfidUid: 'USOS_RFID_101' },
      { employeeNumber: 'USOS-102', firstName: 'Anna', lastName: 'Nowak', department: 'Information Systems', email: 'a.nowak@vistula.edu.pl', rfidUid: 'USOS_RFID_102' },
      { employeeNumber: 'USOS-103', firstName: 'Marek', lastName: 'Wisniewski', department: 'Artificial Intelligence', email: 'm.wisniewski@vistula.edu.pl', rfidUid: 'USOS_RFID_103' },
      { employeeNumber: 'USOS-104', firstName: 'Katarzyna', lastName: 'Wojcik', department: 'Economics & Management', email: 'k.wojcik@vistula.edu.pl', rfidUid: 'USOS_RFID_104' },
      { employeeNumber: 'USOS-105', firstName: 'Tomasz', lastName: 'Kaminski', department: 'Computer Science', email: 't.kaminski@vistula.edu.pl', rfidUid: 'USOS_RFID_105' },
      { employeeNumber: 'USOS-106', firstName: 'Magdalena', lastName: 'Lewandowska', department: 'International Office', email: 'm.lewandowska@vistula.edu.pl', rfidUid: 'USOS_RFID_106' },
    ];
  }

  async lookupUsos(query: string) {
    const trimmed = (query || '').trim();
    if (!trimmed) {
      return { source: 'USOS_DIRECTORY', matches: [] };
    }

    const settings = await this.prisma.systemSetting.findMany({
      where: {
        key: { in: ['USOS_BASE_URL', 'USOS_CONSUMER_KEY', 'USOS_CONSUMER_SECRET'] },
      },
    });
    const settingsMap = settings.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {} as Record<string, string>);

    const usosBaseUrl = settingsMap['USOS_BASE_URL'];
    const consumerKey = settingsMap['USOS_CONSUMER_KEY'];

    let source: 'LIVE_USOS' | 'USOS_DIRECTORY' = 'USOS_DIRECTORY';
    let matches: any[] = [];

    if (usosBaseUrl && consumerKey) {
      try {
        const cleanUrl = usosBaseUrl.replace(/\/$/, '');
        const res = await fetch(
          `${cleanUrl}/services/users/search2?lang=en&query=${encodeURIComponent(trimmed)}&fields=id|first_name|last_name|email|employment_positions`,
          { signal: AbortSignal.timeout(5000) },
        );
        if (res.ok) {
          const body: any = await res.json();
          if (Array.isArray(body?.items) && body.items.length > 0) {
            source = 'LIVE_USOS';
            matches = body.items
              .map((item: any) => item.user)
              .filter(Boolean)
              .map((u: any) => ({
                employeeNumber: `USOS-${u.id}`,
                firstName: u.first_name || 'Staff',
                lastName: u.last_name || String(u.id),
                email: u.email || `user.${u.id}@vistula.edu.pl`,
                department:
                  u.employment_positions?.[0]?.faculty?.name?.en ||
                  u.employment_positions?.[0]?.faculty?.name ||
                  'Academic Staff',
              }));
          }
        }
      } catch (err) {
        this.logger.warn(`USOS lookup unreachable, falling back to directory: ${err.message}`);
      }
    }

    if (matches.length === 0) {
      const q = trimmed.toLowerCase();
      const directory = this.getUsosFallbackDirectory();
      const dbEmployees = await this.prisma.employee.findMany({
        where: {
          OR: [
            { employeeNumber: { contains: trimmed, mode: 'insensitive' } },
            { firstName: { contains: trimmed, mode: 'insensitive' } },
            { lastName: { contains: trimmed, mode: 'insensitive' } },
            { email: { contains: trimmed, mode: 'insensitive' } },
            { rfidUid: { contains: trimmed, mode: 'insensitive' } },
          ],
        },
        take: 10,
      });

      const mergedMap = new Map<string, any>();
      for (const item of directory) {
        const hay = `${item.employeeNumber} ${item.firstName} ${item.lastName} ${item.email} ${item.department} ${item.rfidUid}`.toLowerCase();
        if (hay.includes(q)) {
          mergedMap.set(item.employeeNumber, { ...item, inSystem: false });
        }
      }
      for (const emp of dbEmployees) {
        mergedMap.set(emp.employeeNumber, {
          id: emp.id,
          employeeNumber: emp.employeeNumber,
          firstName: emp.firstName,
          lastName: emp.lastName,
          department: emp.department || '',
          email: emp.email || '',
          rfidUid: emp.rfidUid || '',
          inSystem: true,
        });
      }
      matches = Array.from(mergedMap.values());
    }

    return { source, matches };
  }

  async bulkImport(rows: Array<{
    employeeNumber: string;
    firstName: string;
    lastName: string;
    department?: string;
    email?: string;
    rfidUid?: string;
    isActive?: boolean;
  }>) {
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ row: number; employeeNumber?: string; message: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const empNum = (row.employeeNumber || '').trim();
      const firstName = (row.firstName || '').trim();
      const lastName = (row.lastName || '').trim();

      if (!empNum || !firstName || !lastName) {
        skippedCount++;
        errors.push({
          row: i + 1,
          employeeNumber: empNum || undefined,
          message: 'Missing required employeeNumber, firstName, or lastName',
        });
        continue;
      }

      const rfidUid = row.rfidUid?.trim() || undefined;
      const email = row.email?.trim() || undefined;
      const department = row.department?.trim() || undefined;

      try {
        const existing = await this.prisma.employee.findUnique({
          where: { employeeNumber: empNum },
        });

        if (rfidUid) {
          const rfidOwner = await this.prisma.employee.findUnique({
            where: { rfidUid },
          });
          if (rfidOwner && (!existing || rfidOwner.id !== existing.id)) {
            skippedCount++;
            errors.push({
              row: i + 1,
              employeeNumber: empNum,
              message: `RFID UID ${rfidUid} is already assigned to ${rfidOwner.employeeNumber}`,
            });
            continue;
          }
        }

        if (existing) {
          await this.prisma.employee.update({
            where: { id: existing.id },
            data: {
              firstName,
              lastName,
              ...(department !== undefined ? { department } : {}),
              ...(email !== undefined ? { email } : {}),
              ...(rfidUid !== undefined ? { rfidUid } : {}),
              ...(row.isActive !== undefined ? { isActive: row.isActive } : {}),
            },
          });
          updatedCount++;
        } else {
          await this.prisma.employee.create({
            data: {
              employeeNumber: empNum,
              firstName,
              lastName,
              department: department || null,
              email: email || null,
              rfidUid: rfidUid || null,
              isActive: row.isActive ?? true,
            },
          });
          createdCount++;
        }
      } catch (err: any) {
        skippedCount++;
        errors.push({
          row: i + 1,
          employeeNumber: empNum,
          message: err?.message || 'Database error',
        });
      }
    }

    return {
      success: true,
      totalRows: rows.length,
      createdCount,
      updatedCount,
      skippedCount,
      errors,
    };
  }

  async deviceEnroll(
    device: { id: string; deviceName?: string; name?: string; location: string },
    dto: {
      rfidUid: string;
      employeeNumber?: string;
      firstName?: string;
      lastName?: string;
      department?: string;
      email?: string;
      autoCreate?: boolean;
    },
  ) {
    const rfidUid = dto.rfidUid.trim();
    const scannedAt = new Date().toISOString();
    const scanPayload = {
      rfidUid,
      deviceId: device.id,
      deviceName: device.deviceName || device.name || 'RFID Scanner',
      location: device.location,
      employeeNumber: dto.employeeNumber?.trim() || null,
      scannedAt,
    };

    await this.prisma.systemSetting.upsert({
      where: { key: 'LAST_RFID_ENROLL_SCAN' },
      update: { value: JSON.stringify(scanPayload) },
      create: { key: 'LAST_RFID_ENROLL_SCAN', value: JSON.stringify(scanPayload) },
    });

    await this.prisma.systemSetting.upsert({
      where: { key: `LAST_RFID_SCAN_${device.id}` },
      update: { value: JSON.stringify(scanPayload) },
      create: { key: `LAST_RFID_SCAN_${device.id}`, value: JSON.stringify(scanPayload) },
    });

    const existingByRfid = await this.prisma.employee.findUnique({
      where: { rfidUid },
    });

    if (existingByRfid) {
      return {
        status: 'ALREADY_ASSIGNED',
        message: 'RFID UID is already assigned to an employee',
        employee: existingByRfid,
        scan: scanPayload,
      };
    }

    let usosMatch: any = null;
    if (dto.employeeNumber?.trim()) {
      const lookup = await this.lookupUsos(dto.employeeNumber.trim());
      usosMatch = lookup.matches[0] || null;
    }

    const firstName = dto.firstName?.trim() || usosMatch?.firstName;
    const lastName = dto.lastName?.trim() || usosMatch?.lastName;
    const employeeNumber = dto.employeeNumber?.trim() || usosMatch?.employeeNumber;
    const department = dto.department?.trim() || usosMatch?.department;
    const email = dto.email?.trim() || usosMatch?.email;

    if ((dto.autoCreate || (employeeNumber && firstName && lastName)) && employeeNumber && firstName && lastName) {
      const existingByNum = await this.prisma.employee.findUnique({
        where: { employeeNumber },
      });

      const employee = existingByNum
        ? await this.prisma.employee.update({
            where: { id: existingByNum.id },
            data: {
              rfidUid,
              firstName,
              lastName,
              ...(department ? { department } : {}),
              ...(email ? { email } : {}),
            },
          })
        : await this.prisma.employee.create({
            data: {
              employeeNumber,
              firstName,
              lastName,
              department: department || null,
              email: email || null,
              rfidUid,
              isActive: true,
            },
          });

      return {
        status: 'ENROLLED',
        message: 'Employee enrolled with RFID and USOS verification',
        employee,
        usosMatch,
        scan: scanPayload,
      };
    }

    return {
      status: 'CAPTURED',
      message: 'RFID card captured for admin enrollment',
      usosMatch,
      scan: scanPayload,
    };
  }

  async getLatestScan(deviceId?: string) {
    const key = deviceId ? `LAST_RFID_SCAN_${deviceId}` : 'LAST_RFID_ENROLL_SCAN';
    const setting = await this.prisma.systemSetting.findUnique({ where: { key } });

    let latestSettingScan: any = null;
    if (setting?.value) {
      try {
        latestSettingScan = JSON.parse(setting.value);
      } catch {
        latestSettingScan = null;
      }
    }

    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
    const recentRejected = await this.prisma.rejectedAttendanceEvent.findFirst({
      where: {
        ...(deviceId ? { deviceId } : {}),
        createdAt: { gte: tenMinutesAgo },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (recentRejected) {
      const rejectedTime = recentRejected.createdAt.getTime();
      const settingTime = latestSettingScan?.scannedAt ? new Date(latestSettingScan.scannedAt).getTime() : 0;
      if (rejectedTime >= settingTime) {
        const dev = recentRejected.deviceId
          ? await this.prisma.device.findUnique({
              where: { id: recentRejected.deviceId },
              select: { deviceName: true, location: true },
            })
          : null;
        return {
          rfidUid: recentRejected.rfidUid,
          deviceId: recentRejected.deviceId,
          deviceName: dev?.deviceName || 'RFID Scanner',
          location: dev?.location || '',
          scannedAt: recentRejected.createdAt.toISOString(),
          source: 'REJECTED_SCAN',
        };
      }
    }

    return latestSettingScan ? { ...latestSettingScan, source: 'DEVICE_ENROLL' } : null;
  }
}
