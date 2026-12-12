import {
  IsString,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  IsInt,
  IsNumber,
  Min,
  Length,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ShiftType } from '@prisma/client';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const TIME_REGEX_MESSAGE = 'must be in HH:mm format (00:00 to 23:59)';
const emptyToUndefined = ({ value }: { value: any }) =>
  value === '' || value === null ? undefined : value;

export class CreateShiftDto {
  @ApiProperty({ description: 'Name of the shift', example: 'Standard Morning Shift' })
  @IsNotEmpty()
  @IsString()
  @Length(1, 100)
  name: string;

  @ApiProperty({ enum: ShiftType, description: 'Type of shift', example: ShiftType.FIXED })
  @IsNotEmpty()
  @IsEnum(ShiftType)
  type: ShiftType;

  @ApiPropertyOptional({ description: 'Start time in HH:mm format', example: '08:00' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: `startTime ${TIME_REGEX_MESSAGE}` })
  startTime?: string;

  @ApiPropertyOptional({ description: 'End time in HH:mm format', example: '17:00' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: `endTime ${TIME_REGEX_MESSAGE}` })
  endTime?: string;

  @ApiPropertyOptional({ description: 'Second session start time for split shifts (HH:mm)', example: '13:00' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: `splitStartTime ${TIME_REGEX_MESSAGE}` })
  splitStartTime?: string;

  @ApiPropertyOptional({ description: 'Second session end time for split shifts (HH:mm)', example: '17:00' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: `splitEndTime ${TIME_REGEX_MESSAGE}` })
  splitEndTime?: string;

  @ApiPropertyOptional({ description: 'Required daily working hours for flexible shifts', example: 8.0 })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsNumber()
  @Min(0)
  requiredHours?: number;

  @ApiPropertyOptional({ description: 'Grace period in minutes before marked as late', default: 5, example: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  lateGracePeriodMinutes?: number;

  @ApiPropertyOptional({ description: 'Grace period in minutes before marked as early departure', default: 15, example: 15 })
  @IsOptional()
  @IsInt()
  @Min(0)
  earlyLeaveGracePeriodMinutes?: number;

  @ApiPropertyOptional({ description: 'Maximum allowed late minutes before flagged', default: 120, example: 120 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxLateMinutes?: number;

  @ApiPropertyOptional({ description: 'Minutes after end time before overtime begins', default: 30, example: 30 })
  @IsOptional()
  @IsInt()
  @Min(0)
  overtimeThresholdMinutes?: number;

  @ApiPropertyOptional({ description: 'Unpaid break duration in minutes', default: 0, example: 60 })
  @IsOptional()
  @IsInt()
  @Min(0)
  breakDurationMinutes?: number;

  @ApiPropertyOptional({ description: 'Automatic checkout time if no exit scan recorded (HH:mm)', example: '23:59' })
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, { message: `automaticCheckoutTime ${TIME_REGEX_MESSAGE}` })
  automaticCheckoutTime?: string;
}
