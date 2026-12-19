import { Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/interfaces/auth.types';
import { JobRecord, JobType } from '../jobs/entities/job-record.entity';
import { JobsService } from '../jobs/jobs.service';

type RecommendationRequestDto = {
  craving: string;
  dietaryTags?: string[];
  maxBudgetCents?: number;
};

@Injectable()
export class AiService {
  constructor(private readonly jobsService: JobsService) {}

  enqueueRecommendation(
    dto: RecommendationRequestDto,
    actor: AuthenticatedUser,
  ): JobRecord {
    return this.jobsService.enqueue(JobType.AI_RECOMMEND, actor.sub, async () => {
      // Simulate non-blocking LLM call latency
      await new Promise((resolve) => setTimeout(resolve, 400));

      const isFasting =
        dto.craving.toLowerCase().includes('fasting') ||
        (dto.dietaryTags ?? []).includes('vegan');

      const suggestions = isFasting
        ? [
            { dish: 'Beyaynetu Platter', reason: 'Classic Ethiopian fasting combo', estPriceCents: 28000 },
            { dish: 'Shiro Tegabino', reason: 'Rich chickpea stew served sizzling', estPriceCents: 24000 },
          ]
        : [
            { dish: 'Doro Wat', reason: 'Slow-simmered berbere chicken stew', estPriceCents: 45000 },
            { dish: 'Special Tibs', reason: 'Sauteed beef with rosemary & jalapeno', estPriceCents: 42000 },
          ];

      const filtered = dto.maxBudgetCents
        ? suggestions.filter((s) => s.estPriceCents <= dto.maxBudgetCents!)
        : suggestions;

      return {
        prompt: dto.craving,
        suggestions: filtered,
        generatedAt: new Date().toISOString(),
      };
    });
  }
}