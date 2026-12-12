import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignRfidDto {
  @ApiProperty({ example: '50D24545A' })
  @IsString()
  @IsNotEmpty()
  rfidUid: string;
}
