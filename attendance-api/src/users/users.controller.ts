import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List all user accounts (Admin, HR, Supervisor, Employee)' })
  findAll() {
    return this.usersService.findAllUsers();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new HR, Admin, or Supervisor account' })
  create(
    @Body()
    body: {
      username: string;
      email: string;
      role: UserRole;
      password?: string;
      sendEmail?: boolean;
    },
  ) {
    return this.usersService.createUser(body);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or disable a user account' })
  toggleStatus(
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
    @Req() req: any,
  ) {
    return this.usersService.toggleUserStatus(id, Boolean(body.isActive), req.user.id);
  }

  @Post(':id/reset-password')
  @ApiOperation({ summary: 'Reset user password and send reset email' })
  resetPassword(
    @Param('id') id: string,
    @Body() body: { newPassword?: string; sendEmail?: boolean },
  ) {
    return this.usersService.resetUserPassword(id, body || {});
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a user account permanently' })
  remove(@Param('id') id: string, @Req() req: any) {
    return this.usersService.deleteUser(id, req.user.id);
  }
}

