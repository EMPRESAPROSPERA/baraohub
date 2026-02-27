import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  InternalServerErrorException,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { StrategyAiService } from './services/strategy-ai.service';
import { CampaignAnalysisService } from './services/campaign-analysis.service';
import { MarketingAiService } from './services/marketing-ai.service';
import { MarketingTrackerService } from './services/marketing-tracker.service';
import { ContentMiningService } from './services/content-mining.service';
import { CopywriterService } from './services/copywriter.service';
import { CreativeGeneratorService } from './services/creative-generator.service';
import { StrategyGeneratorService } from './services/strategy-generator.service';
import { GenerateStrategyDto } from './dto/generate-strategy.dto';
import { AnalyzeCampaignDto } from './dto/analyze-campaign.dto';
import { AdaptHookDto, AdaptHookResponseDto } from './dto/adapt-hook.dto';
import {
  TrackMarketingEventDto,
  TrackMarketingEventResponseDto,
} from './dto/marketing-tracker.dto';
import { MineContentDto, MineContentResponseDto } from './dto/content-mining.dto';
import {
  GenerateCopyDto,
  GenerateCopyResponseDto,
} from './dto/copywriter.dto';
import {
  GenerateCreativeDto,
  GenerateCreativeResponseDto,
} from './dto/creative-generator.dto';
import {
  GenerateMarketingStrategyDto,
  GenerateMarketingStrategyResponseDto,
} from './dto/strategy-generator.dto';
import { AuthGuard } from '@nestjs/passport';
import { UserPayload } from '../common/decorators/user-payload.decorator';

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
    private readonly marketingAiService: MarketingAiService,
    private readonly marketingTrackerService: MarketingTrackerService,
    private readonly contentMiningService: ContentMiningService,
    private readonly copywriterService: CopywriterService,
    private readonly creativeGeneratorService: CreativeGeneratorService,
    private readonly strategyGeneratorService: StrategyGeneratorService,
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

  /**
   * Adapt marketing hook to company context
   *
   * Uses AI to adapt marketing headlines/hooks to specific company context.
   * Automatically resolves company information from user profile.
   *
   * **Company Resolution**:
   * 1. RPC function (ideal)
   * 2. Admin check + first company (for superadmin)
   * 3. Legacy company link table
   *
   * @param dto Adapt hook request
   * @param user Current user payload
   * @param authorization Authorization header
   * @returns Adapted hook response
   */
  @Post('adapt-hook')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Adaptar hook de marketing',
    description: 'Adapta headlines/hooks para o contexto específico da empresa usando IA',
  })
  @ApiResponse({
    status: 200,
    description: 'Hook adaptado com sucesso',
    type: AdaptHookResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos ou hook não fornecido',
    example: {
      statusCode: 400,
      message: 'Hook não fornecido',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 402,
    description: 'Créditos de IA esgotados',
  })
  @ApiResponse({
    status: 429,
    description: 'Muitas solicitações',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  async adaptHook(
    @Body() dto: AdaptHookDto,
    @UserPayload() user: unknown,
    @Headers('authorization') authorization?: string,
  ): Promise<AdaptHookResponseDto> {
    try {
      // Extract token from authorization header
      const token = authorization?.replace('Bearer ', '');

      return await this.marketingAiService.adaptHook(
        dto,
        user?.sub || user?.id,
        token,
      );
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to adapt hook: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Track marketing event
   *
   * Records marketing events from landing pages and campaigns.
   * Automatically creates or updates leads from form submissions.
   * Tracks UTM parameters and updates landing page statistics.
   *
   * **Event Types**: page_view, form_submit, click, etc
   *
   * **Form Submission Handling**:
   * - Creates new lead if email doesn't exist
   * - Updates existing lead with new information
   * - Records email, name, phone, and UTM parameters
   *
   * **Statistics Updates**:
   * - Increments total_visits on page_view
   * - Increments total_conversions on form_submit
   *
   * @param dto Track event request
   * @param cfConnectingIp Cloudflare IP header
   * @param xForwardedFor X-Forwarded-For header
   * @param xRealIp X-Real-IP header
   * @param userAgent User-Agent header
   * @returns Track event response with event ID and optional lead ID
   */
  @Post('track')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rastrear evento de marketing',
    description:
      'Registra eventos de marketing (page view, form submit, etc) de landing pages e campanhas',
  })
  @ApiResponse({
    status: 200,
    description: 'Evento rastreado com sucesso',
    type: TrackMarketingEventResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos ou landing page/campaign não encontrado',
    example: {
      statusCode: 400,
      message: 'Invalid landing page or campaign',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor',
  })
  async trackEvent(
    @Body() dto: TrackMarketingEventDto,
    @Headers('cf-connecting-ip') cfConnectingIp?: string,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
    @Headers('user-agent') userAgent?: string,
  ): Promise<TrackMarketingEventResponseDto> {
    try {
      // Determine IP address from headers (prioritize Cloudflare)
      const ipAddress = cfConnectingIp || xForwardedFor || xRealIp || 'unknown';

      return await this.marketingTrackerService.trackEvent(
        dto,
        ipAddress,
        userAgent
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to track event: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Mine marketing content trends
   *
   * Analyzes marketing trends for a specific niche using AI.
   * Identifies successful content formats, hooks, engagement rates, and performance metrics.
   * Saves results to database for future reference.
   *
   * **Output**: 3 examples of successful content strategies:
   * - Platform (Instagram, TikTok, Meta Ads, Google Ads)
   * - Content type (Reels, Stories, Carousel, Short Video, Ad)
   * - Performance metrics (views, engagement rate, CTR, ROAS)
   * - Hook/copy used
   * - Explanation of why it works
   * - Reference URL
   *
   * @param dto Mine content request with search term
   * @param user Current user payload
   * @returns Content mining response with trend analysis
   */
  @Post('mine-content')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Garimpamento de conteúdo de marketing',
    description:
      'Analisa tendências de marketing para um nicho específico usando IA',
  })
  @ApiResponse({
    status: 200,
    description: 'Análise de tendências concluída com sucesso',
    type: MineContentResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Termo de busca não fornecido',
    example: {
      statusCode: 400,
      message: 'Search term is required',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor ou API de IA',
  })
  async mineContent(
    @Body() dto: MineContentDto,
    @UserPayload() user: unknown,
  ): Promise<MineContentResponseDto> {
    try {
      return await this.contentMiningService.mineContent(
        dto,
        user?.sub || user?.id
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to mine content: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Generate marketing copy variations
   *
   * Creates multiple marketing copy variations with AI.
   * Generates persuasive, high-conversion messaging with mental triggers.
   *
   * **Output Features**:
   * - 3 copy variations per request
   * - Explanations for why each copy works
   * - Mental triggers used (urgency, scarcity, social proof, etc)
   * - Automatic saving to database for auditing
   *
   * **Supported Channels**:
   * - feed: Instagram Feed posts
   * - stories: Instagram Stories
   * - ad: Paid ads (Meta/Google)
   * - whatsapp: WhatsApp messages
   * - email: Email marketing
   *
   * @param dto Copy generation request with type, objective, and product info
   * @param user Current user payload
   * @returns Generated copy variations with metadata
   */
  @Post('generate-copy')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Gerar variações de copy com IA',
    description:
      'Cria múltiplas variações de copy persuasivo e de alta conversão com gatilhos mentais',
  })
  @ApiResponse({
    status: 200,
    description: 'Copy variations generated successfully',
    type: GenerateCopyResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
    example: {
      statusCode: 400,
      message: 'Invalid copyType',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Não autorizado',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro no servidor ou API de IA',
  })
  async generateCopy(
    @Body() dto: GenerateCopyDto,
    @UserPayload() user: unknown,
  ): Promise<GenerateCopyResponseDto> {
    try {
      const companyId =
        user?.user_metadata?.company_id || user?.company_id;
      const userId = user?.sub || user?.id;

      if (!companyId || !userId) {
        throw new BadRequestException(
          'Company ID and User ID are required',
        );
      }

      return await this.copywriterService.generateCopy(
        dto,
        userId,
        companyId,
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate copy: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Generate marketing creative with AI images
   *
   * Creates AI-generated marketing creatives with images.
   * Supports carousel (5 slides), video thumbnails, and single images.
   *
   * **Features**:
   * - Auto-generates headlines if not provided
   * - Supports 4 formats: feed (1:1), stories (9:16), reels (9:16), landscape (16:9)
   * - Optional base images for generation refinement
   * - Correction mode for iterative refinement
   * - Automatic image upload to Supabase storage
   * - Database persistence with metadata
   *
   * **Creative Types**:
   * - carousel: 5-slide carousel with images
   * - video: Video thumbnail
   * - single_image: Single static image
   *
   * @param dto Creative generation request
   * @param user Current user payload
   * @returns Generated creative with image URLs and metadata
   */
  @Post('generate-creative')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Gerar criativo de marketing com IA',
    description:
      'Cria criativos de marketing com imagens geradas por IA (carrossel, vídeo ou imagem única)',
  })
  @ApiResponse({
    status: 200,
    description: 'Creative generated and saved successfully',
    type: GenerateCreativeResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 402,
    description: 'Insufficient credits',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate creative',
  })
  async generateCreative(
    @Body() dto: GenerateCreativeDto,
    @UserPayload() user: unknown,
  ): Promise<GenerateCreativeResponseDto> {
    try {
      const companyId =
        user?.user_metadata?.company_id || user?.company_id;
      const userId = user?.sub || user?.id;

      if (!companyId || !userId) {
        throw new BadRequestException(
          'Company ID and User ID are required',
        );
      }

      return await this.creativeGeneratorService.generateCreative(
        dto,
        userId,
        companyId,
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException ||
        error instanceof HttpException
      ) {
        throw error;
      }

      // Handle specific error patterns
      if (
        error instanceof Error &&
        error.message.includes('Limite de requisições')
      ) {
        throw new HttpException(
          'Limite de requisições atingido. Aguarde alguns instantes e tente novamente.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (
        error instanceof Error &&
        error.message.includes('Créditos')
      ) {
        throw new HttpException(
          'Créditos de IA esgotados. Adicione créditos em Settings → Workspace → Usage.',
          HttpStatus.PAYMENT_REQUIRED,
        );
      }

      throw new InternalServerErrorException(
        `Failed to generate creative: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Generate comprehensive marketing strategy
   *
   * Creates detailed marketing strategy with AI recommendations for:
   * - Recommended marketing channels
   * - Audience insights
   * - Budget allocation by channel
   * - Content strategy
   * - KPIs to track
   * - Practical next steps
   *
   * @param dto Strategy generation request with objective, budget, product info, duration
   * @param user Current user payload
   * @returns Generated marketing strategy with metadata
   */
  @Post('generate-strategy-full')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Gerar estratégia de marketing completa',
    description:
      'Cria estratégia de marketing com análise de canais, orçamento, conteúdo e KPIs',
  })
  @ApiResponse({
    status: 200,
    description: 'Strategy generated successfully',
    type: GenerateMarketingStrategyResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
    example: {
      statusCode: 400,
      message: 'objective is required',
      error: 'Bad Request',
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to generate strategy',
  })
  async generateMarketingStrategy(
    @Body() dto: GenerateMarketingStrategyDto,
    @UserPayload() user: unknown,
  ): Promise<GenerateMarketingStrategyResponseDto> {
    try {
      const companyId =
        user?.user_metadata?.company_id || user?.company_id;
      const userId = user?.sub || user?.id;

      if (!companyId || !userId) {
        throw new BadRequestException(
          'Company ID and User ID are required',
        );
      }

      return await this.strategyGeneratorService.generateStrategy(
        dto,
        userId,
        companyId,
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate strategy: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
