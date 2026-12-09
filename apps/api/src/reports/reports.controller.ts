import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { CreateReportSchema, type CreateReportInput } from '@pawsconnect/shared';
import { AuthGuard, CurrentUser } from '../auth/auth.guards';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ReportsService } from './reports.service';

@Controller('pets/:id/reports')
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  async createReport(
    @Param('id', new ParseUUIDPipe()) petId: string,
    @CurrentUser() user: User,
    @Body(new ZodValidationPipe(CreateReportSchema)) body: CreateReportInput,
  ) {
    return this.reportsService.createReport(petId, user, body);
  }
}
