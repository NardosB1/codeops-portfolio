import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../../common/interfaces/auth.types';
import { AiService } from './ai.service';

@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('recommendations')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Queue an async AI meal recommendation (returns 202 + jobId)' })
  @ApiAcceptedResponse({ description: 'Job queued; poll GET /api/v1/jobs/:id for result' })
  requestRecommendations(
    @Body() dto: Parameters<AiService['enqueueRecommendation']>[0],
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const job = this.aiService.enqueueRecommendation(dto, user);
    return {
      jobId: job.id,
      status: job.status,
      pollUrl: `/api/v1/jobs/${job.id}`,
    };
  }
}