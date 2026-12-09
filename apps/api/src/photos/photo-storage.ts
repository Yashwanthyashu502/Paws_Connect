import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';

export const PHOTO_STORAGE = Symbol('PHOTO_STORAGE');

export interface PhotoStorage {
  save(buffer: Buffer, filename: string, contentType: string): Promise<string>;
  remove(url: string): Promise<void>;
}

@Injectable()
export class LocalPhotoStorage implements PhotoStorage {
  private readonly uploadDir = join(process.cwd(), 'uploads');

  async save(buffer: Buffer, filename: string): Promise<string> {
    await mkdir(this.uploadDir, { recursive: true });
    const safeName = `${randomUUID()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await writeFile(join(this.uploadDir, safeName), buffer);
    return `/uploads/${safeName}`;
  }

  async remove(url: string): Promise<void> {
    if (!url.startsWith('/uploads/')) return;
    const file = url.slice('/uploads/'.length);
    await unlink(join(this.uploadDir, file)).catch(() => undefined);
  }
}

@Injectable()
export class SupabasePhotoStorage implements PhotoStorage {
  private getConfig(): { baseUrl: string; key: string; bucket: string } {
    const baseUrl = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? 'pet-photos';
    if (!baseUrl || !key) {
      throw new Error(
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set when STORAGE_PROVIDER=supabase.',
      );
    }
    return { baseUrl: baseUrl.replace(/\/$/, ''), key, bucket };
  }

  async save(
    buffer: Buffer,
    filename: string,
    contentType: string,
  ): Promise<string> {
    const { baseUrl, key, bucket } = this.getConfig();
    const objectPath = `${Date.now()}-${randomUUID()}-${filename}`;
    const res = await fetch(
      `${baseUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          apikey: key,
          'Content-Type': contentType,
          'x-upsert': 'false',
        },
        body: new Uint8Array(buffer),
      },
    );
    if (!res.ok) {
      throw new Error(`Supabase Storage upload failed with status ${res.status}`);
    }
    return `${baseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
  }

  async remove(url: string): Promise<void> {
    const { baseUrl, key, bucket } = this.getConfig();
    const prefix = `${baseUrl}/storage/v1/object/public/${bucket}/`;
    if (!url.startsWith(prefix)) return;
    const objectPath = url.slice(prefix.length);
    await fetch(`${baseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${key}`,
        apikey: key,
      },
    }).catch(() => undefined);
  }
}
