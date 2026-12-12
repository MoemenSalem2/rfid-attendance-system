import { IsString, IsNotEmpty, IsOptional, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAttendanceDto {
  @ApiProperty({ description: 'Optional unique event ID from the device', required: false })
  @IsOptional()
  @IsString()
  eventId?: string;

  @ApiProperty({ description: 'The RFID UID of the card' })
  @IsNotEmpty()
  @IsString()
  rfidUid: string;

  @ApiProperty({ description: 'Optional ISO 8601 timestamp from the device (defaults to server time if omitted)', required: false })
  @IsOptional()
  @IsDateString()
  timestamp?: string;
}
