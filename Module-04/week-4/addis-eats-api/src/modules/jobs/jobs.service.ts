import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AuthenticatedUser, Role } from '../../common/interfaces/auth.types';
import { JobRecord, JobStatus, JobType } from './entities/job-record.entity';

type JobHandler = () => Promise<Record<string, unknown>>;

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);
  private readonly jobs = new Map<string, JobRecord>();

  enqueue(
    type: JobType,
    ownerId: string,
    handler: JobHandler,
  ): JobRecord {
    const now = new Date();
    const record: JobRecord = {
      id: randomUUID(),
      type,
      status: JobStatus.PENDING,
      ownerId,
      resultJson: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    };

    this.jobs.set(record.id, record);

    // Fire-and-forget async execution so the HTTP thread returns 202 immediately
    setImmediate(() => {
      void this.executeJob(record.id, handler);
    });

    return record;
  }

  findById(jobId: string, actor: AuthenticatedUser): JobRecord {
    const record = this.jobs.get(jobId);
    if (!record) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }

    const isAdmin = actor.roles.includes(Role.ADMIN);
    if (!isAdmin && record.ownerId !== actor.sub) {
      throw new ForbiddenException('You do not have access to this job');
    }

    return record;
  }

  private async executeJob(jobId: string, handler: JobHandler): Promise<void> {
    const record = this.jobs.get(jobId);
    if (!record) return;

    record.status = JobStatus.PROCESSING;
    record.updatedAt = new Date();

    try {
      const result = await handler();
      record.status = JobStatus.COMPLETED;
      record.resultJson = result;
      record.updatedAt = new Date();
      this.logger.log(`Job completed: ${record.id} (${record.type})`);
    } catch (err) {
      record.status = JobStatus.FAILED;
      record.errorMessage = err instanceof Error ? err.message : 'Job failed';
      record.updatedAt = new Date();
      this.logger.error(`Job failed: ${record.id} - ${record.errorMessage}`);
    }
  }
}