import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateRestaurantDto {
  @ApiProperty({ example: 'Yod Abyssinia' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly name!: string;

  @ApiProperty({ example: 'Bole' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  readonly area!: string;

  @ApiProperty({ example: 'Bole Medhanialem, Addis Ababa' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  readonly address!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  readonly isOpen?: boolean;
}