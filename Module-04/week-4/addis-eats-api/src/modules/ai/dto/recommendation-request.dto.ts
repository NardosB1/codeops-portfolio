import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from "class-validator";

export class RecommendationRequestDto {
  @ApiProperty({ example: "spicy vegetarian dinner" })
  @IsString()
  @MaxLength(200)
  craving!: string;

  @ApiPropertyOptional({ type: [String], example: ["vegan"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dietaryTags?: string[];

  @ApiPropertyOptional({
    example: 50000,
    description: "Maximum budget in santim",
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  maxBudgetCents?: number;
}
