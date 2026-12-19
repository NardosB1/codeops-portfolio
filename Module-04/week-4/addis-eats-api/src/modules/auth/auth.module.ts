import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { InMemoryRefreshTokenRepository } from './repositories/in-memory-refresh-token.repository';
import { REFRESH_TOKEN_REPOSITORY } from './repositories/refresh-token.repository.interface';

@Module({
  imports: [UsersModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: REFRESH_TOKEN_REPOSITORY,
      useClass: InMemoryRefreshTokenRepository,
    },
  ],
  exports: [JwtModule, AuthService],
})
export class AuthModule {}