import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBooleanString, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class FindRestaurantsQueryDto {
  @ApiPropertyOptional({ example: 'Bole' })
  @IsOptional()
  @IsString()
  readonly area?: string;

  @ApiPropertyOptional({ enum: ['true', 'false'] })
  @IsOptional()
  @IsBooleanString()
  readonly isOpen?: string;

  @ApiPropertyOptional({ enum: ['name', 'area'], default: 'name' })
  @IsOptional()
  @IsIn(['name', 'area'])
  readonly sort: 'name' | 'area' = 'name';

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  readonly limit: number = 20;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  readonly offset: number = 0;
}