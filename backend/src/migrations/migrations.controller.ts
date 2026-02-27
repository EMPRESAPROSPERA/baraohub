import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { MigrationsService } from './migrations.service';

@Controller('api/migrations')
export class MigrationsController {
  constructor(private migrationsService: MigrationsService) {}

  /**
   * Execute Story 7.2: Add hub_company_id to product_variations
   */
  @Post('story-7-2')
  @HttpCode(HttpStatus.OK)
  async executeStory72(@Body() body: { confirmExecute: boolean }) {
    if (!body.confirmExecute) {
      return {
        success: false,
        message: 'Migration not executed. Set confirmExecute: true to proceed.',
      };
    }

    return this.migrationsService.executeStory72();
  }
}
