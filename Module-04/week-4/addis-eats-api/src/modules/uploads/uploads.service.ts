import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface UploadResult {
  fileId: string;
  detectedMime: string;
  sizeBytes: number;
  url: string;
}

@Injectable()
export class UploadsService {
  private readonly uploadDir = resolve(process.cwd(), 'uploads');

  constructor() {
    mkdirSync(this.uploadDir, { recursive: true });
  }

  saveMenuImage(buffer: Buffer): UploadResult {
    const detected = this.detectImageMime(buffer);
    if (!detected) {
      throw new UnprocessableEntityException(
        'File signature does not match a valid JPEG, PNG, or WebP image',
      );
    }

    const fileId = randomUUID();
    const filename = `${fileId}.${detected.ext}`;
    const fullPath = resolve(this.uploadDir, filename);

    // Server-generated UUID filename blocks path traversal (../) attacks
    writeFileSync(fullPath, buffer);

    return {
      fileId,
      detectedMime: detected.mime,
      sizeBytes: buffer.byteLength,
      url: `/uploads/${filename}`,
    };
  }

  private detectImageMime(
    buffer: Buffer,
  ): { mime: string; ext: 'jpg' | 'png' | 'webp' } | null {
    if (buffer.length < 12) return null;

    // JPEG magic bytes: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { mime: 'image/jpeg', ext: 'jpg' };
    }

    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return { mime: 'image/png', ext: 'png' };
    }

    // WebP magic bytes: RIFF....WEBP
    const riff = buffer.subarray(0, 4).toString('ascii');
    const webp = buffer.subarray(8, 12).toString('ascii');
    if (riff === 'RIFF' && webp === 'WEBP') {
      return { mime: 'image/webp', ext: 'webp' };
    }

    return null;
  }
}