import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  GenerateMarketingStrategyDto,
  GenerateMarketingStrategyResponseDto,
  StrategyContent,
} from '../dto/strategy-generator.dto';

/**
 * Marketing Strategy Generator Service
 *
 * Generates comprehensive marketing strategies with AI.
 * Provides actionable recommendations for channels, budgets, content, and KPIs.
 *
 * Moved from Supabase Edge Function to NestJS backend service
 * to eliminate vendor lock-in and improve type safety.
 */
@Injectable()
export class StrategyGeneratorService {
  private readonly logger = new Logger(StrategyGeneratorService.name);
  private readonly lovableApiKey: string;
  private readonly lovableApiUrl =
    'https://ai.gateway.lovable.dev/v1/chat/completions';

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.lovableApiKey = this.configService.get<string>(
      'LOVABLE_API_KEY',
      '',
    );

    if (!this.lovableApiKey) {
      this.logger.warn('⚠️ LOVABLE_API_KEY not configured - AI features disabled');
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
   * @param dto Strategy generation request
   * @param userId Current user ID
   * @param companyId Current company ID
   * @returns Generated marketing strategy with metadata
   */
  async generateStrategy(
    dto: GenerateMarketingStrategyDto,
    userId: string,
    companyId: string,
  ): Promise<GenerateMarketingStrategyResponseDto> {
    this.logger.log(
      `Generating marketing strategy: objective=${dto.objective}, budget=R$${dto.budget}`,
    );

    try {
      // Validate input
      this.validateStrategyData(dto);

      if (!this.lovableApiKey) {
        throw new InternalServerErrorException(
          'Serviço temporariamente indisponível. Entre em contato com o suporte.',
        );
      }

      // Step 1: Generate strategy with AI
      const strategyContent = await this.generateStrategyWithAi(dto);

      // Step 2: Save to database
      const savedStrategy = await this.saveStrategyToDB(
        companyId,
        userId,
        dto,
        strategyContent,
      );

      this.logger.log(`Strategy generated and saved: ${savedStrategy.id}`);

      return {
        id: savedStrategy.id,
        objective: dto.objective,
        budget: dto.budget,
        productInfo: dto.productInfo,
        duration: dto.duration,
        targetAudience: dto.targetAudience || 'Não especificado',
        strategyContent,
        createdAt: savedStrategy.created_at,
      };
    } catch (error) {
      this.logger.error(
        `Strategy generation error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate strategy: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Validate strategy input data
   */
  private validateStrategyData(dto: GenerateMarketingStrategyDto): void {
    if (!dto.objective || dto.objective.trim().length === 0) {
      throw new BadRequestException('objective is required');
    }

    if (dto.budget === undefined || dto.budget < 0) {
      throw new BadRequestException('budget must be a non-negative number');
    }

    if (!dto.productInfo || dto.productInfo.trim().length === 0) {
      throw new BadRequestException('productInfo is required');
    }

    if (dto.duration === undefined || dto.duration < 1) {
      throw new BadRequestException('duration must be at least 1 day');
    }
  }

  /**
   * Generate strategy using Lovable AI
   */
  private async generateStrategyWithAi(
    dto: GenerateMarketingStrategyDto,
  ): Promise<StrategyContent> {
    try {
      this.logger.debug(`Calling Lovable AI for strategy generation...`);

      const prompt = `Crie uma estratégia de marketing completa para:

Objetivo: ${dto.objective}
Orçamento: R$ ${dto.budget}
Produto/Serviço: ${dto.productInfo}
Duração: ${dto.duration} dias
Público-Alvo: ${dto.targetAudience || 'Não especificado'}

Retorne uma estratégia em formato JSON com:
- recommended_channels: array de canais (Meta Ads, Google Ads, Instagram, TikTok, etc)
- audience_insights: insights sobre o público
- budget_allocation: sugestão de distribuição de orçamento por canal
- content_strategy: tipos de conteúdo recomendados
- kpis: principais métricas a acompanhar
- next_steps: array de próximos passos práticos`;

      const response = await fetch(this.lovableApiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.lovableApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'system',
              content:
                'Você é um especialista em marketing digital e estratégia de campanhas. Crie estratégias detalhadas, práticas e baseadas em dados reais do mercado.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        this.logger.error(`Lovable AI error: ${response.status} - ${errorData}`);
        throw new InternalServerErrorException(
          `Failed to generate strategy: ${response.status}`,
        );
      }

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content;

      if (!aiResponse) {
        throw new InternalServerErrorException(
          'API returned empty response. Try again later.',
        );
      }

      this.logger.debug(`AI response received, parsing strategy...`);

      // Try to extract JSON from AI response
      let strategyContent: StrategyContent = {};
      try {
        const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
        const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

        if (parsed) {
          strategyContent = {
            recommendedChannels: parsed.recommended_channels,
            audienceInsights: parsed.audience_insights,
            budgetAllocation: parsed.budget_allocation,
            contentStrategy: parsed.content_strategy,
            kpis: parsed.kpis,
            nextSteps: parsed.next_steps,
          };
        } else {
          strategyContent = { fullResponse: aiResponse };
        }
      } catch (parseError) {
        this.logger.warn(`Failed to parse strategy JSON, using full response`);
        strategyContent = { fullResponse: aiResponse };
      }

      return strategyContent;
    } catch (error) {
      this.logger.error(
        `AI analysis error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate strategy: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Save strategy to database
   */
  private async saveStrategyToDB(
    companyId: string,
    userId: string,
    dto: GenerateMarketingStrategyDto,
    strategyContent: StrategyContent,
  ): Promise<any> {
    try {
      this.logger.debug(`Saving strategy to database...`);

      const { data: savedStrategy, error } = await this.supabaseAdmin
        .from('marketing_strategies')
        .insert({
          company_id: companyId,
          user_id: userId,
          objective: dto.objective,
          budget: dto.budget,
          product_info: dto.productInfo,
          duration: dto.duration,
          target_audience: dto.targetAudience,
          strategy_content: strategyContent,
        })
        .select()
        .single();

      if (error) {
        this.logger.error(`Database save error: ${error.message}`);
        throw new InternalServerErrorException(
          'Failed to save strategy to database',
        );
      }

      this.logger.log(`Strategy saved with ID: ${savedStrategy.id}`);
      return savedStrategy;
    } catch (error) {
      this.logger.error(
        `Save error: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }
}
