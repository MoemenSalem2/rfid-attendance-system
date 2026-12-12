import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { BootstrapService } from './bootstrap.service';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    SettingsModule,
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
          throw new Error('Fatal: JWT_SECRET environment variable is missing.');
        }
        return {
          secret,
          signOptions: { expiresIn: '3650d' }, // 10 years (persistent session until explicit logout)
        };
      },
    }),
  ],
  providers: [AuthService, JwtStrategy, BootstrapService],
  exports: [BootstrapService],
  controllers: [AuthController],
})
export class AuthModule {}
