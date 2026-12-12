import { Controller, Post, Body, Req, Res, UseGuards, Get } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Login and get JWT token in cookie' })
  async login(@Req() req: any, @Res({ passthrough: true }) res: Response, @Body() loginDto: LoginDto) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const result = await this.authService.login(loginDto.username, loginDto.password, ipAddress);
    
    if (result.accessToken) {
      res.cookie('jwt', result.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 10 * 365 * 24 * 60 * 60 * 1000, // 10 years (never expires automatically)
      });
    }
    return result;
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout and clear cookie' })
  async logout(@Req() req: any, @Res({ passthrough: true }) res: Response) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const result = await this.authService.logout(req.user.id, req.user.username, ipAddress);
    
    res.clearCookie('jwt', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    
    return result;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile' })
  getProfile(@Req() req: any) {
    return req.user;
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset email' })
  async forgotPassword(@Req() req: any, @Body() body: { email: string }) {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    return this.authService.requestPasswordReset(body?.email, ipAddress);
  }
}
