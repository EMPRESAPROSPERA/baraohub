import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { StrategyAiService } from './services/strategy-ai.service';
import { CampaignAnalysisService } from './services/campaign-analysis.service';
import { GenerateStrategyDto } from './dto/generate-strategy.dto';
import { AnalyzeCampaignDto } from './dto/analyze-campaign.dto';
import { AuthGuard } from '@nestjs/passport';

/**
 * Marketing API endpoints
 * Handles marketing-related operations including AI-powered strategy generation and campaign analysis
 */
@ApiTags('Marketing')
@Controller('api/marketing')
export class MarketingController {
  constructor(
    private readonly strategyAiService: StrategyAiService,
    private readonly campaignAnalysisService: CampaignAnalysisService,
  ) {}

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

  /**
   * Analyze campaign performance with AI insights
   * @param dto Campaign analysis request
   * @returns Campaign analysis with metrics and recommendations
   */
  @Post('analyze')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Analyze campaign performance using Claude AI' })
  @ApiResponse({
    status: 200,
    description: 'Campaign analyzed successfully',
    schema: {
      properties: {
        status: { type: 'string', example: 'success' },
        campaign_id: { type: 'string', format: 'uuid' },
        metrics: {
          type: 'object',
          properties: {
            ctr: { type: 'number', description: 'Click-Through Rate' },
            cpc: { type: 'number', description: 'Cost Per Click' },
            cpa: { type: 'number', description: 'Cost Per Acquisition' },
            roas: { type: 'number', description: 'Return on Ad Spend' },
            conversion_rate: { type: 'number' },
          },
        },
        summary: { type: 'string', description: 'AI analysis summary' },
        recommendations: { type: 'array', items: { type: 'string' } },
        analyzed_at: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 504, description: 'Timeout' })
  async analyzeCampaign(@Body() dto: AnalyzeCampaignDto) {
    const result = await this.campaignAnalysisService.analyzeCampaign({
      campaign_id: dto.campaign_id,
      views: dto.views,
      clicks: dto.clicks,
      conversions: dto.conversions,
      spend: dto.spend,
    });

    return {
      status: 'success',
      ...result,
    };
  }
}
