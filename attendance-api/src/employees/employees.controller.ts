import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  ParseUUIDPipe,
  Delete,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { AssignRfidDto } from './dto/assign-rfid.dto';
import { BulkImportEmployeesDto } from './dto/bulk-import-employees.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('employees')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Create a new employee' })
  @ApiResponse({ status: 201, description: 'The employee has been successfully created.' })
  create(@Body() createEmployeeDto: CreateEmployeeDto) {
    return this.employeesService.create(createEmployeeDto);
  }

  @Post('sync-usos')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Synchronize university staff and employees from USOS API into the database' })
  syncFromUsos() {
    return this.employeesService.syncFromUsos();
  }

  @Post('bulk-import')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Bulk import or update employees from Excel/CSV rows' })
  bulkImport(@Body() dto: BulkImportEmployeesDto) {
    return this.employeesService.bulkImport(dto.rows);
  }

  @Get('usos-lookup')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Lookup university staff details in USOS by name, email, or employee number' })
  lookupUsos(@Query('query') query: string) {
    return this.employeesService.lookupUsos(query);
  }

  @Get('latest-scan')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Get the latest RFID card scan captured from an edge scanner device' })
  getLatestScan(@Query('deviceId') deviceId?: string) {
    return this.employeesService.getLatestScan(deviceId);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'List employees with pagination and search' })
  findAll(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('search') search?: string,
  ) {
    return this.employeesService.findAll(
      skip ? parseInt(skip, 10) : undefined,
      take ? parseInt(take, 10) : undefined,
      search,
    );
  }

  @Get('me')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'Get profile of the currently logged-in employee' })
  async getMyProfile(@Req() req: any) {
    return this.employeesService.findEmployeeByUserId(req.user.id);
  }

  @Get('me/history')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.SUPERVISOR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'Get attendance history of the currently logged-in employee' })
  async getMyHistory(
    @Req() req: any,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const employee = await this.employeesService.findEmployeeByUserId(req.user.id);
    return this.employeesService.getHistory(
      employee.id,
      skip ? parseInt(skip, 10) : undefined,
      take ? parseInt(take, 10) : undefined,
    );
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'Get an employee by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    if (req.user.role === UserRole.EMPLOYEE) {
      const myEmployee = await this.employeesService.findEmployeeByUserId(req.user.id);
      if (myEmployee.id !== id) {
        throw new ForbiddenException('You are not authorized to view other employee records.');
      }
    }
    return this.employeesService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Update an employee' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateEmployeeDto: UpdateEmployeeDto) {
    return this.employeesService.update(id, updateEmployeeDto);
  }

  @Patch(':id/disable')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Disable an employee' })
  disable(@Param('id', ParseUUIDPipe) id: string) {
    return this.employeesService.disable(id);
  }

  @Post(':id/assign-rfid')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Assign an RFID to an employee' })
  assignRfid(@Param('id', ParseUUIDPipe) id: string, @Body() assignRfidDto: AssignRfidDto) {
    return this.employeesService.assignRfid(id, assignRfidDto);
  }

  @Post(':id/replace-rfid')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Replace a lost RFID card for an employee' })
  replaceRfid(@Param('id', ParseUUIDPipe) id: string, @Body() assignRfidDto: AssignRfidDto) {
    return this.employeesService.assignRfid(id, assignRfidDto);
  }

  @Get(':id/history')
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.EMPLOYEE)
  @ApiOperation({ summary: 'Get detailed attendance history for an employee' })
  async getHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    if (req.user.role === UserRole.EMPLOYEE) {
      const myEmployee = await this.employeesService.findEmployeeByUserId(req.user.id);
      if (myEmployee.id !== id) {
        throw new ForbiddenException('You are not authorized to view other employee history.');
      }
    }
    return this.employeesService.getHistory(
      id,
      skip ? parseInt(skip, 10) : undefined,
      take ? parseInt(take, 10) : undefined,
    );
  }

  @Post(':id/create-account')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Generate a User account for the employee to access the Self-Service Portal' })
  createAccount(@Param('id', ParseUUIDPipe) id: string) {
    return this.employeesService.createAccount(id);
  }

  @Delete(':id/account')
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Remove Portal Access for an employee' })
  removeAccount(@Param('id', ParseUUIDPipe) id: string) {
    return this.employeesService.removeAccount(id);
  }
}
