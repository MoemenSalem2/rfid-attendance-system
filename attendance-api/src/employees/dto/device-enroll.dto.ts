import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class DeviceEnrollDto {
  @ApiProperty({ example: 'USOS_RFID_201' })
  @IsString()
  rfidUid: string;

  @ApiProperty({ example: 'USOS-106', required: false })
  @IsString()
  @IsOptional()
  employeeNumber?: string;

  @ApiProperty({ example: 'Magdalena', required: false })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiProperty({ example: 'Lewandowska', required: false })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiProperty({ example: 'International Office', required: false })
  @IsString()
  @IsOptional()
  department?: string;

  @ApiProperty({ example: 'm.lewandowska@vistula.edu.pl', required: false })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: false, required: false })
  @IsBoolean()
  @IsOptional()
  autoCreate?: boolean;
}
