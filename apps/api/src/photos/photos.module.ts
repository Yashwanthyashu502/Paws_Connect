import { Global, Module } from '@nestjs/common';
import {
  LocalPhotoStorage,
  PHOTO_STORAGE,
  SupabasePhotoStorage,
} from './photo-storage';
import { PhotosService } from './photos.service';

@Global()
@Module({
  providers: [
    PhotosService,
    {
      provide: PHOTO_STORAGE,
      useFactory: () => {
        const provider = process.env.STORAGE_PROVIDER ?? 'local';
        return provider === 'supabase'
          ? new SupabasePhotoStorage()
          : new LocalPhotoStorage();
      },
    },
  ],
  exports: [PhotosService, PHOTO_STORAGE],
})
export class PhotosModule {}
