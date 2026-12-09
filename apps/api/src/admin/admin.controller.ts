import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ResolveReportSchema,
  type ResolveReportInput,
} from '@pawsconnect/shared';
import { AdminGuard, AuthGuard } from '../auth/auth.guards';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('reports')
  async getReports() {
    return this.adminService.getReportsAndMetrics();
  }

  @Patch('reports/:id')
  async resolveReport(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(ResolveReportSchema)) body: ResolveReportInput,
  ) {
    return this.adminService.resolveReport(id, body);
  }
}
