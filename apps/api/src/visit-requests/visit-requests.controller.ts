import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import {
  CreateVisitRequestSchema,
  DecideVisitRequestSchema,
  type CreateVisitRequestInput,
  type DecideVisitRequestInput,
} from '@pawsconnect/shared';
import { AuthGuard, CurrentUser } from '../auth/auth.guards';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { VisitRequestsService } from './visit-requests.service';

@Controller()
@UseGuards(AuthGuard)
export class VisitRequestsController {
  constructor(private readonly visitRequestsService: VisitRequestsService) {}

  @Post('pets/:id/visit-requests')
  async createRequest(
    @Param('id', new ParseUUIDPipe()) petId: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(CreateVisitRequestSchema))
    body: CreateVisitRequestInput,
  ) {
    return this.visitRequestsService.createRequest(petId, user, body);
  }

  @Get('pets/:id/visit-requests')
  async getRequestsForPet(
    @Param('id', new ParseUUIDPipe()) petId: string,
    @CurrentUser() user: User,
  ) {
    return this.visitRequestsService.getRequestsForPet(petId, user);
  }

  @Get('me/visit-requests')
  async getMyRequests(@CurrentUser() user: User) {
    return this.visitRequestsService.getMyRequests(user.id);
  }

  @Patch('visit-requests/:id')
  async decideRequest(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(DecideVisitRequestSchema))
    body: DecideVisitRequestInput,
  ) {
    return this.visitRequestsService.decideRequest(id, user, body);
  }

  @Get('visit-requests/:id/contact')
  async getContact(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: User,
  ) {
    return this.visitRequestsService.getApprovedContact(id, user);
  }
}
