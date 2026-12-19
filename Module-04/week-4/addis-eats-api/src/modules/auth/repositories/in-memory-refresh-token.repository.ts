import { Injectable } from '@nestjs/common';
import {
  RefreshTokenRecord,
  RefreshTokenRepository,
} from './refresh-token.repository.interface';

@Injectable()
export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private readonly tokens = new Map<string, RefreshTokenRecord>();

  async save(record: RefreshTokenRecord): Promise<void> {
    this.tokens.set(record.jti, record);
  }

  async findByJti(jti: string): Promise<RefreshTokenRecord | null> {
    return this.tokens.get(jti) ?? null;
  }

  async markRevoked(jti: string, replacedByJti?: string): Promise<void> {
    const existing = this.tokens.get(jti);
    if (!existing) return;
    existing.revokedAt = new Date();
    if (replacedByJti) {
      existing.replacedByJti = replacedByJti;
    }
    this.tokens.set(jti, existing);
  }

  async revokeAllForUser(userId: string): Promise<void> {
    const now = new Date();
    for (const [jti, record] of this.tokens.entries()) {
      if (record.userId === userId && record.revokedAt === null) {
        record.revokedAt = now;
        this.tokens.set(jti, record);
      }
    }
  }
}