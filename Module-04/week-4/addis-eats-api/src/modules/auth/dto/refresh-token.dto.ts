import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({ description: 'Opaque signed refresh JWT' })
  @IsString()
  @MinLength(1)
  refreshToken!: string;
}