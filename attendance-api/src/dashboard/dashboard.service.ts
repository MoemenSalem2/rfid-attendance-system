import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DevicesService } from '../devices/devices.service';
import { AttendanceStatus } from '@prisma/client';
import { formatInTimeZone } from 'date-fns-tz';

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private devicesService: DevicesService,
  ) {}

  async getSummary() {
    const TIMEZONE = 'Europe/Warsaw';
    const now = new Date();
    const dateString = formatInTimeZone(now, TIMEZONE, 'yyyy-MM-dd');
    const dateParts = dateString.split('-');
    
    // Today's UTC Date at midnight (representing the business day)
    const today = new Date(Date.UTC(parseInt(dateParts[0], 10), parseInt(dateParts[1], 10) - 1, parseInt(dateParts[2], 10)));
    
    // Bounds for timestamp checking
    const startOfDay = today;
    const endOfDay = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    const [
      presentCount,
      lateCount,
      activeEmployeesCount,
      rejectedCount,
      manualEntriesCount,
      deviceSummary,
      attendanceRecords,
      recentEvents,
      activeEmployeesWithToday,
      approvedLeavesToday
    ] = await Promise.all([
      this.prisma.attendanceRecord.count({
        where: { attendanceDate: today },
      }),
      this.prisma.attendanceRecord.count({
        where: { attendanceDate: today, status: AttendanceStatus.LATE },
      }),
      this.prisma.employee.count({
        where: { isActive: true },
      }),
      this.prisma.rejectedAttendanceEvent.count({
        where: { eventTimestamp: { gte: startOfDay, lt: endOfDay } },
      }),
      this.prisma.manualAttendanceLog.count({
        where: { createdAt: { gte: startOfDay, lt: endOfDay } },
      }),
      this.devicesService.getSummary(),
      this.prisma.attendanceRecord.findMany({
        where: { attendanceDate: today },
        select: { overtimeMinutes: true }
      }),
      this.prisma.attendanceEvent.findMany({
        where: { status: 'ACCEPTED' },
        orderBy: { eventTimestamp: 'desc' },
        take: 10,
      }),
      this.prisma.employee.findMany({
        where: { isActive: true },
        orderBy: { firstName: 'asc' },
        include: {
          attendanceRecords: {
            where: { attendanceDate: today },
            take: 1,
          },
        },
      }),
      this.prisma.leaveRequest.findMany({
        where: {
          status: 'APPROVED',
          startDate: { lte: today },
          endDate: { gte: today },
        },
        select: { employeeId: true, type: true },
      }),
    ]);

    const onLeaveSet = new Set(approvedLeavesToday.map(l => l.employeeId));
    const absentCount = Math.max(0, activeEmployeesCount - presentCount - onLeaveSet.size);
    
    // Percentage Calculations
    const attendancePercent = activeEmployeesCount > 0 ? Math.round((presentCount / activeEmployeesCount) * 100) : 0;
    const latePercent = activeEmployeesCount > 0 ? Math.round((lateCount / activeEmployeesCount) * 100) : 0;
    const absencePercent = activeEmployeesCount > 0 ? Math.round((absentCount / activeEmployeesCount) * 100) : 0;
    
    const totalDevices = deviceSummary.online + deviceSummary.offline;
    const deviceHealthPercent = totalDevices > 0 ? Math.round((deviceSummary.online / totalDevices) * 100) : 0;
    
    // Total Overtime
    const totalOvertimeMinutes = attendanceRecords.reduce((sum, r) => sum + (r.overtimeMinutes || 0), 0);

    // Mini Trend (last 3 days)
    const trends = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const ds = formatInTimeZone(d, TIMEZONE, 'yyyy-MM-dd');
      const dp = ds.split('-');
      const utcMidnight = new Date(Date.UTC(parseInt(dp[0], 10), parseInt(dp[1], 10) - 1, parseInt(dp[2], 10)));
      const count = await this.prisma.attendanceRecord.count({ where: { attendanceDate: utcMidnight } });
      trends.push({ date: ds, present: count });
    }

    const recentActivity = recentEvents.map(ev => ({
      id: ev.id,
      employeeName: ev.employeeName || ev.employeeNumber || ev.rfidUid,
      timestamp: ev.eventTimestamp,
      scanType: ev.scanType || 'CHECK_IN',
      source: ev.source || 'RFID',
    }));

    const todayStatus = activeEmployeesWithToday.map(emp => {
      const rec = emp.attendanceRecords[0];
      const isOnLeave = onLeaveSet.has(emp.id);
      let status: 'PRESENT' | 'LATE' | 'ON_LEAVE' | 'ABSENT' = 'ABSENT';
      if (rec) {
        status = rec.status === AttendanceStatus.LATE ? 'LATE' : 'PRESENT';
      } else if (isOnLeave) {
        status = 'ON_LEAVE';
      }
      const lastSeen = rec?.checkOut || rec?.checkIn || null;
      return {
        employeeId: emp.id,
        employeeNumber: emp.employeeNumber,
        employeeName: `${emp.firstName} ${emp.lastName}`,
        department: emp.department,
        status,
        checkIn: rec?.checkIn || null,
        checkOut: rec?.checkOut || null,
        lastSeen,
      };
    });

    const deptMap = new Map<
      string,
      { department: string; total: number; present: number; late: number; onLeave: number; absent: number }
    >();
    for (const row of todayStatus) {
      const dept = row.department?.trim() || 'Unassigned';
      const entry = deptMap.get(dept) || {
        department: dept,
        total: 0,
        present: 0,
        late: 0,
        onLeave: 0,
        absent: 0,
      };
      entry.total += 1;
      if (row.status === 'PRESENT') entry.present += 1;
      else if (row.status === 'LATE') entry.late += 1;
      else if (row.status === 'ON_LEAVE') entry.onLeave += 1;
      else entry.absent += 1;
      deptMap.set(dept, entry);
    }

    const departmentBreakdown = Array.from(deptMap.values())
      .map(d => ({
        ...d,
        attendancePercent:
          d.total > 0 ? Math.round(((d.present + d.late) / d.total) * 100) : 0,
      }))
      .sort((a, b) => a.department.localeCompare(b.department));

    return {
      presentToday: presentCount,
      absentToday: absentCount,
      lateToday: lateCount,
      onLeaveToday: onLeaveSet.size,
      onlineDevices: deviceSummary.online,
      offlineDevices: deviceSummary.offline,
      rejectedScansToday: rejectedCount,
      manualEntriesToday: manualEntriesCount,
      attendancePercent,
      latePercent,
      absencePercent,
      totalOvertimeMinutes,
      activeEmployees: activeEmployeesCount,
      deviceHealthPercent,
      trends,
      recentActivity,
      todayStatus,
      departmentBreakdown,
    };
  }

  async getAnalytics() {
    const TIMEZONE = 'Europe/Warsaw';
    const now = new Date();
    
    // Calculate last 7 days bounds
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateString = formatInTimeZone(d, TIMEZONE, 'yyyy-MM-dd');
      const dateParts = dateString.split('-');
      const utcMidnight = new Date(Date.UTC(parseInt(dateParts[0], 10), parseInt(dateParts[1], 10) - 1, parseInt(dateParts[2], 10)));
      dates.push({ date: dateString, utcDate: utcMidnight });
    }

    // 1. Trends: Fetch attendance for last 7 days
    const trendsPromises = dates.map(async ({ date, utcDate }) => {
      const count = await this.prisma.attendanceRecord.count({ where: { attendanceDate: utcDate } });
      return { date, present: count };
    });
    const trends = await Promise.all(trendsPromises);

    // Today's date for department & punctuality stats
    const todayStr = formatInTimeZone(now, TIMEZONE, 'yyyy-MM-dd');
    const todayParts = todayStr.split('-');
    const todayUtc = new Date(Date.UTC(parseInt(todayParts[0], 10), parseInt(todayParts[1], 10) - 1, parseInt(todayParts[2], 10)));

    // 2. Departments: Fetch attendance by department for today
    const employeesWithAttendance = await this.prisma.employee.findMany({
      where: { isActive: true },
      include: {
        attendanceRecords: {
          where: { attendanceDate: todayUtc }
        }
      }
    });

    const departmentStats: Record<string, { present: number, total: number, onTime: number }> = {};
    let onTime = 0;
    let late = 0;
    let absent = 0;

    employeesWithAttendance.forEach(emp => {
      const dept = emp.department || 'Unknown';
      if (!departmentStats[dept]) {
        departmentStats[dept] = { present: 0, total: 0, onTime: 0 };
      }
      departmentStats[dept].total++;

      const record = emp.attendanceRecords[0];
      if (record) {
        departmentStats[dept].present++;
        if (record.status === AttendanceStatus.ON_TIME) {
          onTime++;
          departmentStats[dept].onTime++;
        }
        else late++;
      } else {
        absent++;
      }
    });

    const departments = Object.keys(departmentStats).map(dept => ({
      name: dept,
      present: departmentStats[dept].present,
      absent: departmentStats[dept].total - departmentStats[dept].present
    }));

    // 3. Punctuality
    const punctuality = [
      { name: 'On Time', value: onTime },
      { name: 'Late', value: late },
      { name: 'Absent', value: absent }
    ];

    // 4. Leaderboard
    const leaderboard = Object.keys(departmentStats).map(dept => {
      const stats = departmentStats[dept];
      const score = stats.total > 0 ? Math.round((stats.onTime / stats.total) * 100) : 0;
      return {
        department: dept,
        score,
        present: stats.present,
        total: stats.total
      };
    }).sort((a, b) => b.score - a.score);

    // 5. Heatmap (Campus Traffic based on Device Location)
    const endOfToday = new Date(todayUtc.getTime() + 24 * 60 * 60 * 1000);
    const eventsToday = await this.prisma.attendanceEvent.groupBy({
      by: ['deviceId'],
      where: {
        eventTimestamp: {
          gte: todayUtc,
          lt: endOfToday
        }
      },
      _count: {
        id: true
      }
    });

    const devices = await this.prisma.device.findMany({
      where: { id: { in: eventsToday.map(e => e.deviceId) } },
      select: { id: true, location: true }
    });

    const heatmapMap: Record<string, number> = {};
    eventsToday.forEach(event => {
      const device = devices.find(d => d.id === event.deviceId);
      const loc = device?.location || 'Unknown';
      heatmapMap[loc] = (heatmapMap[loc] || 0) + event._count.id;
    });

    const heatmap = Object.keys(heatmapMap).map(loc => ({
      location: loc,
      count: heatmapMap[loc]
    }));

    return { trends, departments, punctuality, leaderboard, heatmap };
  }
}
