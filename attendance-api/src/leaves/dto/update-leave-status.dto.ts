import { IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { LeaveRequestStatus } from '@prisma/client';

export class UpdateLeaveStatusDto {
  @ApiProperty({
    enum: LeaveRequestStatus,
    description: 'New leave request status (APPROVED or REJECTED)',
    example: LeaveRequestStatus.APPROVED,
  })
  @IsNotEmpty()
  @IsEnum(LeaveRequestStatus)
  status: LeaveRequestStatus;
}
