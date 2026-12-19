import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Role } from '../../../common/interfaces/auth.types';

export class RegisterDto {
  @ApiProperty({ example: 'abebe@addiseats.et' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Abebe Bikila' })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiProperty({ example: 'Str0ngP@ssword!', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiPropertyOptional({
    enum: [Role.CUSTOMER, Role.VENDOR, Role.COURIER],
    default: Role.CUSTOMER,
    description: 'ADMIN cannot be self-assigned during public registration',
  })
  @IsOptional()
  @IsEnum([Role.CUSTOMER, Role.VENDOR, Role.COURIER])
  role?: Role.CUSTOMER | Role.VENDOR | Role.COURIER;
}