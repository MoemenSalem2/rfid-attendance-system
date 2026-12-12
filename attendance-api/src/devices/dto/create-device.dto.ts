import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDeviceDto {
  @ApiProperty({ example: 'MAIN_GATE', description: 'Name of the device' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  deviceName: string;

  @ApiPropertyOptional({ example: 'University Main Gate', description: 'Physical location of the device' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string;

  @ApiPropertyOptional({
    example: 'custom_strong_api_key_or_leave_blank_to_generate',
    description: 'Optional custom API key. If omitted, a cryptographically secure random key will be generated.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  apiKey?: string;
}
