import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import sharp from 'sharp';
import { AppError } from '../common/app-error';
import { PHOTO_STORAGE, type PhotoStorage } from './photo-storage';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_PHOTOS_PER_PET = 6;

@Injectable()
export class PhotosService {
  constructor(
    @Inject(PHOTO_STORAGE) private readonly storage: PhotoStorage,
  ) {}

  validateUploadFile(file: Express.Multer.File): void {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new AppError(
        'INVALID_FILE_TYPE',
        'Only JPG, PNG, and WebP images are allowed.',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (file.size > MAX_PHOTO_BYTES) {
      throw new AppError(
        'FILE_TOO_LARGE',
        'Each photo must be 5 MB or smaller.',
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async processAndStore(file: Express.Multer.File): Promise<string> {
    this.validateUploadFile(file);

    let fullWebp: Buffer;
    try {
      fullWebp = await sharp(file.buffer)
        .rotate()
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      throw new AppError(
        'INVALID_IMAGE',
        'Could not process the uploaded image. Please choose a valid JPG, PNG, or WebP photo.',
        HttpStatus.BAD_REQUEST,
      );
    }

    const baseName = file.originalname.replace(/\.[^.]+$/, '') || 'pet';
    return this.storage.save(fullWebp, `${baseName}.webp`, 'image/webp');
  }

  async removeStored(url: string): Promise<void> {
    await this.storage.remove(url);
  }
}
