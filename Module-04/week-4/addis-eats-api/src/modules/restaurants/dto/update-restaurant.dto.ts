import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateRestaurantDto {
  @ApiPropertyOptional({ example: 'Yod Abyssinia Traditional' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  readonly name?: string;

  @ApiPropertyOptional({ example: 'Kazanchis' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  readonly area?: string;

  @ApiPropertyOptional({ example: 'Near ECA, Addis Ababa' })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  readonly address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  readonly isOpen?: boolean;
}