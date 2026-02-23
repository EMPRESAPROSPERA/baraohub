import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { StrategyAiService } from './services/strategy-ai.service';
import { GenerateStrategyDto } from './dto/generate-strategy.dto';
import { AuthGuard } from '@nestjs/passport';

/**
 * Marketing API endpoints
 * Handles marketing-related operations including AI-powered strategy generation
 */
@ApiTags('Marketing')
@Controller('api/marketing')
export class MarketingController {
  constructor(private readonly strategyAiService: StrategyAiService) {}

  /**
   * Generate marketing strategy using AI
   * @param dto Strategy generation request
   * @returns Generated marketing strategy
   */
  @Post('strategy')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate marketing strategy using Claude AI' })
  @ApiResponse({
    status: 200,
    description: 'Strategy generated successfully',
    schema: {
      properties: {
        status: { type: 'string', example: 'success' },
        strategy: { type: 'string' },
        generated_at: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 504, description: 'Timeout' })
  async generateStrategy(@Body() dto: GenerateStrategyDto) {
    const result = await this.strategyAiService.generateStrategy(
      dto.company_id,
      dto.product_type,
      dto.market_segment,
    );

    return {
      status: 'success',
      company_id: dto.company_id,
      product_type: dto.product_type,
      market_segment: dto.market_segment,
      ...result,
    };
  }
}
