import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { SupabasePhotoStorage } from '../src/photos/photo-storage';

function loadEnv(): void {
  const candidates = [
    join(process.cwd(), '.env'),
    join(process.cwd(), 'apps', 'api', '.env'),
  ];
  for (const p of candidates) {
    if (existsSync(p) && typeof process.loadEnvFile === 'function') {
      process.loadEnvFile(p);
      break;
    }
  }
}

async function main(): Promise<void> {
  loadEnv();
  const prisma = new PrismaClient();
  const storage = new SupabasePhotoStorage();

  const localPhotos = await prisma.petPhoto.findMany({
    where: { url: { startsWith: '/uploads/' } },
  });

  if (localPhotos.length === 0) {
    console.log('No local /uploads/ photos found to migrate.');
    await prisma.$disconnect();
    return;
  }

  for (const photo of localPhotos) {
    const filename = photo.url.replace('/uploads/', '');
    const candidatePaths = [
      join(process.cwd(), 'uploads', filename),
      join(process.cwd(), 'apps', 'api', 'uploads', filename),
    ];
    const filePath = candidatePaths.find((p) => existsSync(p));
    if (!filePath) {
      console.warn(`Missing local file for photo ${photo.id}: ${filename}`);
      continue;
    }
    const buf = readFileSync(filePath);
    const publicUrl = await storage.save(buf, filename, 'image/webp');
    await prisma.petPhoto.update({
      where: { id: photo.id },
      data: { url: publicUrl },
    });
    console.log(`Migrated photo ${photo.id} -> ${publicUrl}`);
  }

  await prisma.$disconnect();
}

void main();
