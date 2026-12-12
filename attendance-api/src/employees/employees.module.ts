import { Module } from '@nestjs/common';
import { EmployeesService } from './employees.service';
import { EmployeesController } from './employees.controller';
import { EmployeesDeviceController } from './employees-device.controller';

@Module({
  controllers: [EmployeesController, EmployeesDeviceController],
  providers: [EmployeesService],
  exports: [EmployeesService],
})
export class EmployeesModule {}
