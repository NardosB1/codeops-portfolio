import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMenuItemDto {
  @ApiProperty({ example: 'Doro Wat' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  readonly name!: string;

  @ApiPropertyOptional({ example: 'Spicy chicken stew served with injera and boiled egg' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  readonly description?: string;

  @ApiProperty({ example: 45000, description: 'Price in santim (450.00 ETB)' })
  @IsInt()
  @IsPositive()
  readonly priceCents!: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  readonly isAvailable?: boolean;
}