import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';

export class UpdateMenuItemDto {
  @ApiPropertyOptional({ example: 'Shiro Tegabino' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  readonly name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  readonly description?: string;

  @ApiPropertyOptional({ example: 25000 })
  @IsOptional()
  @IsInt()
  @IsPositive()
  readonly priceCents?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  readonly isAvailable?: boolean;
}