import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignCourierDto {
  @ApiProperty({ format: 'uuid', description: 'User ID of the courier' })
  @IsUUID()
  readonly courierId!: string;
}