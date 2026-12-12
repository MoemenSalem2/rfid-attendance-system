import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeaveRequestType } from '@prisma/client';

export class CreateLeaveDto {
  @ApiPropertyOptional({
    description: 'Target Employee UUID (required for Admin/HR, optional/ignored for self-service Employee)',
    example: '11111111-1111-1111-1111-111111111111',
  })
  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @ApiProperty({
    enum: LeaveRequestType,
    description: 'Type of leave request',
    example: LeaveRequestType.VACATION,
  })
  @IsNotEmpty()
  @IsEnum(LeaveRequestType)
  type: LeaveRequestType;

  @ApiProperty({
    description: 'Start date in ISO format (YYYY-MM-DD or ISO 8601 string)',
    example: '2026-09-10',
  })
  @IsNotEmpty()
  @IsDateString()
  startDate: string;

  @ApiProperty({
    description: 'End date in ISO format (YYYY-MM-DD or ISO 8601 string)',
    example: '2026-09-15',
  })
  @IsNotEmpty()
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({
    description: 'Reason for leave request',
    example: 'Annual vacation',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
