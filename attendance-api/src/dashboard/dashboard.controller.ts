import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get high-level dashboard metrics' })
  getSummary() {
    return this.dashboardService.getSummary();
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get advanced attendance analytics' })
  getAnalytics() {
    return this.dashboardService.getAnalytics();
  }
}
