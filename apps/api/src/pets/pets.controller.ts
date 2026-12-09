import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  createParamDecorator,
  type ExecutionContext,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { User } from '@prisma/client';
import {
  BrowsePetsQuerySchema,
  CreatePetSchema,
  UpdatePetSchema,
  UpdatePetStatusSchema,
  type BrowsePetsQuery,
  type CreatePetInput,
  type UpdatePetInput,
  type UpdatePetStatusInput,
} from '@pawsconnect/shared';
import { z } from 'zod';
import {
  AuthGuard,
  CurrentUser,
  OptionalAuthGuard,
  type AuthenticatedRequest,
} from '../auth/auth.guards';
import { AppError } from '../common/app-error';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MAX_PHOTOS_PER_PET, MAX_PHOTO_BYTES } from '../photos/photos.service';
import { PetsService } from './pets.service';

export const CurrentUserOptional = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User | undefined => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return req.user;
  },
);

const ReorderPhotosSchema = z.object({
  photoIds: z.array(z.string().uuid()).min(1).max(MAX_PHOTOS_PER_PET),
});

@Controller()
export class PetsController {
  constructor(private readonly petsService: PetsService) {}

  @Get('pets')
  async browsePets(
    @Query(new ZodValidationPipe(BrowsePetsQuerySchema)) query: BrowsePetsQuery,
  ) {
    return this.petsService.browsePets(query);
  }

  @Get('pets/:id')
  @UseGuards(OptionalAuthGuard)
  async getPet(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUserOptional() user?: User,
  ) {
    return this.petsService.getPetDetail(id, user);
  }

  @Get('me/pets')
  @UseGuards(AuthGuard)
  async getMyPets(@CurrentUser() user: User) {
    return this.petsService.getMyPets(user.id);
  }

  @Post('pets')
  @UseGuards(AuthGuard)
  async createPet(
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(CreatePetSchema)) body: CreatePetInput,
  ) {
    return this.petsService.createPet(user, body);
  }

  @Patch('pets/:id')
  @UseGuards(AuthGuard)
  async updatePet(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(UpdatePetSchema)) body: UpdatePetInput,
  ) {
    return this.petsService.updatePet(id, user, body);
  }

  @Patch('pets/:id/status')
  @UseGuards(AuthGuard)
  async updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(UpdatePetStatusSchema)) body: UpdatePetStatusInput,
  ) {
    return this.petsService.updateStatus(id, user, body);
  }

  @Post('pets/:id/photos')
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FilesInterceptor('photos', MAX_PHOTOS_PER_PET, {
      limits: { fileSize: MAX_PHOTO_BYTES + 1024 },
    }),
  )
  async uploadPhotos(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: User,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files || files.length === 0) {
      throw new AppError(
        'NO_FILES',
        'Please attach 1 to 6 photos (JPG, PNG, or WebP).',
        HttpStatus.BAD_REQUEST,
      );
    }
    return this.petsService.addPhotos(id, user, files);
  }

  @Patch('pets/:id/photos/reorder')
  @UseGuards(AuthGuard)
  async reorderPhotos(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(ReorderPhotosSchema))
    body: { photoIds: string[] },
  ) {
    return this.petsService.reorderPhotos(id, body.photoIds, user);
  }

  @Delete('pets/:id/photos/:photoId')
  @UseGuards(AuthGuard)
  async deletePhoto(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('photoId', new ParseUUIDPipe()) photoId: string,
    @CurrentUser() user: User,
  ) {
    return this.petsService.removePhoto(id, photoId, user);
  }
}
