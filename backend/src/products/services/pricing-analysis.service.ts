import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PricingAnalysisDto,
  PricingAnalysisResponseDto,
} from '../dto/pricing-analysis.dto';

/**
 * Pricing Analysis Service
 *
 * Provides AI-powered pricing strategy analysis using Lovable AI.
 * Analyzes product pricing in context of costs, margins, and market channel.
 *
 * Moved from Supabase Edge Function to NestJS backend service
 * to eliminate vendor lock-in and improve type safety.
 */
@Injectable()
export class PricingAnalysisService {
  private readonly logger = new Logger(PricingAnalysisService.name);
  private readonly lovableApiKey: string;
  private readonly lovableApiUrl =
    'https://ai.gateway.lovable.dev/v1/chat/completions';

  constructor(private readonly configService: ConfigService) {
    this.lovableApiKey = this.configService.get<string>(
      'LOVABLE_API_KEY',
      '',
    );

    if (!this.lovableApiKey) {
      this.logger.warn('⚠️ LOVABLE_API_KEY not configured - AI features disabled');
    }
  }

  /**
   * Analyze pricing strategy
   *
   * Provides strategic pricing analysis including viability assessment,
   * recommendations, and optimization strategy using AI.
   *
   * @param dto Pricing analysis request with calculation data
   * @returns Analysis with strategic insights
   */
  async analyzePricing(
    dto: PricingAnalysisDto,
  ): Promise<PricingAnalysisResponseDto> {
    this.logger.log(
      `Analyzing pricing for product: ${dto.productName}, channel: ${dto.channel}`,
    );

    try {
      // Validate input
      this.validatePricingData(dto);

      if (!this.lovableApiKey) {
        throw new InternalServerErrorException(
          'Serviço temporariamente indisponível. Entre em contato com o suporte.',
        );
      }

      // Call AI for pricing analysis
      const analysis = await this.generatePricingAnalysis(dto);

      const response: PricingAnalysisResponseDto = {
        analysis,
        analyzedAt: new Date().toISOString(),
      };

      this.logger.log(
        `Pricing analysis completed for: ${dto.productName}`,
      );
      return response;
    } catch (error) {
      this.logger.error(
        `Pricing analysis error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException ||
        error instanceof HttpException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to analyze pricing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Validate pricing input data
   *
   * @param dto Pricing data to validate
   * @throws BadRequestException if validation fails
   */
  private validatePricingData(dto: PricingAnalysisDto): void {
    if (!dto.productName || dto.productName.trim().length === 0) {
      throw new BadRequestException('productName is required');
    }

    if (!dto.channel || dto.channel.trim().length === 0) {
      throw new BadRequestException('channel is required');
    }

    if (!dto.calculation) {
      throw new BadRequestException('calculation object is required');
    }

    const { price, totalCost, mcPercent, netProfitPercent } = dto.calculation;

    if (price === undefined || price < 0) {
      throw new BadRequestException('price must be a non-negative number');
    }

    if (totalCost === undefined || totalCost < 0) {
      throw new BadRequestException('totalCost must be a non-negative number');
    }

    if (mcPercent === undefined || mcPercent < 0) {
      throw new BadRequestException('mcPercent must be a non-negative number');
    }

    if (
      netProfitPercent === undefined ||
      netProfitPercent < 0
    ) {
      throw new BadRequestException(
        'netProfitPercent must be a non-negative number',
      );
    }

    // Validate optional fields
    if (dto.monthlyExpenses !== undefined && dto.monthlyExpenses < 0) {
      throw new BadRequestException(
        'monthlyExpenses must be a non-negative number',
      );
    }

    if (dto.expectedVolume !== undefined && dto.expectedVolume < 0) {
      throw new BadRequestException(
        'expectedVolume must be a non-negative number',
      );
    }
  }

  /**
   * Generate pricing analysis using Lovable AI
   *
   * @param dto Pricing analysis request
   * @returns Analysis text from AI
   */
  private async generatePricingAnalysis(
    dto: PricingAnalysisDto,
  ): Promise<string> {
    try {
      this.logger.debug(`Calling Lovable AI for pricing analysis...`);

      const prompt = `Analise esta precificação estratégica:

Produto: ${dto.productName} | Canal: ${dto.channel}
Preço: R$ ${dto.calculation.price.toFixed(2)}
Custo Total: R$ ${dto.calculation.totalCost.toFixed(2)} (Direto + Variável + Fixo)
MC: ${dto.calculation.mcPercent.toFixed(1)}% | Lucro Líquido: ${dto.calculation.netProfitPercent.toFixed(1)}%
${dto.monthlyExpenses ? `Despesas Fixas: R$ ${dto.monthlyExpenses.toFixed(2)}` : ''}
${dto.expectedVolume ? `Volume Esperado: ${dto.expectedVolume} unidades/mês` : ''}

Forneça análise em 3 parágrafos: 1) Viabilidade 2) Recomendações 3) Estratégia`;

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
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        this.logger.error(
          `Lovable AI error: ${response.status} - ${errorData}`,
        );

        // Handle specific status codes
        if (response.status === 429) {
          throw new HttpException(
            'Limite de requisições excedido. Tente novamente em alguns minutos.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }

        if (response.status === 402) {
          throw new HttpException(
            'Créditos insuficientes para análise. Entre em contato com o suporte.',
            HttpStatus.PAYMENT_REQUIRED,
          );
        }

        throw new HttpException(
          `Failed to analyze pricing: ${response.status}`,
          response.status,
        );
      }

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content;

      if (!aiResponse) {
        throw new InternalServerErrorException(
          'API returned empty response. Try again later.',
        );
      }

      this.logger.debug(`AI response received, analysis generated`);
      return aiResponse;
    } catch (error) {
      this.logger.error(
        `AI analysis error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (
        error instanceof InternalServerErrorException ||
        error instanceof HttpException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to analyze pricing: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
