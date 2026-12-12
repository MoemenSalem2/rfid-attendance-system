import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsOptional, IsString, ValidateNested } from 'class-validator';

export class BulkEmployeeRowDto {
  @ApiProperty({ example: 'USOS-201' })
  @IsString()
  employeeNumber: string;

  @ApiProperty({ example: 'Jan' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Kowalski' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: 'Computer Science', required: false })
  @IsString()
  @IsOptional()
  department?: string;

  @ApiProperty({ example: 'j.kowalski@vistula.edu.pl', required: false })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: 'USOS_RFID_201', required: false })
  @IsString()
  @IsOptional()
  rfidUid?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class BulkImportEmployeesDto {
  @ApiProperty({ type: [BulkEmployeeRowDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkEmployeeRowDto)
  rows: BulkEmployeeRowDto[];
}
