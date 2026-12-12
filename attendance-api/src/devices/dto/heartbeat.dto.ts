import { IsString, IsInt, IsOptional } from 'class-validator';

export class HeartbeatDto {
  @IsString()
  firmwareVersion: string;

  @IsInt()
  freeHeap: number;

  @IsInt()
  queueSize: number;

  @IsInt()
  uptime: number;

  @IsOptional()
  @IsString()
  networkStatus?: string;

  @IsOptional()
  cpuLoad?: number;

  @IsOptional()
  temperature?: number;
}
