import {
  BadRequestException,
  GatewayTimeoutException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Anthropic } from '@anthropic-ai/sdk';

/**
 * IA-powered marketing strategy generation service
 * Generates detailed marketing strategies using Claude API
 * Moved from Supabase Edge Function to NestJS backend service
 */
@Injectable()
export class StrategyAiService {
  private readonly logger = new Logger(StrategyAiService.name);
  private readonly anthropic: Anthropic;
  private readonly timeoutMs = 60000; // 60 seconds for Claude API call

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'ANTHROPIC_API_KEY not configured. IA features will be disabled.',
      );
    } else {
      this.anthropic = new Anthropic({ apiKey });
    }
  }

  /**
   * Generate marketing strategy for a company/product combination
   * @param companyId UUID of the company
   * @param productType Type of product (e.g., "furniture", "lumber")
   * @param marketSegment Target market segment (e.g., "luxury", "industrial")
   * @returns Marketing strategy as detailed text
   * @throws BadRequestException if validation fails
   * @throws InternalServerErrorException if API error
   * @throws GatewayTimeoutException if timeout
   */
  async generateStrategy(
    companyId: string,
    productType: string,
    marketSegment: string,
  ): Promise<{ strategy: string; generatedAt: string }> {
    // Validate inputs
    if (!companyId || !productType || !marketSegment) {
      throw new BadRequestException(
        'Missing required fields: company_id, product_type, market_segment',
      );
    }

    // Validate format (UUID for company_id)
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        companyId,
      )
    ) {
      throw new BadRequestException('Invalid company_id format');
    }

    if (!this.anthropic) {
      throw new InternalServerErrorException(
        'Anthropic API key not configured',
      );
    }

    try {
      this.logger.debug(
        `Generating strategy for company: ${companyId}, product: ${productType}, segment: ${marketSegment}`,
      );

      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const message = await this.anthropic.messages.create(
          {
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 2048,
            messages: [
              {
                role: 'user',
                content: `Generate a detailed marketing strategy for:
Product Type: ${productType}
Market Segment: ${marketSegment}
Company ID: ${companyId}

Include the following sections in your response:
1. Target Audience Profile
2. Value Proposition
3. Recommended Channels
4. Content Strategy
5. Key Performance Indicators (KPIs)
6. Budget Allocation (suggested percentage by channel)
7. Implementation Timeline (30, 60, 90 day plan)
8. Risk Mitigation Strategies

Format your response as clear, actionable recommendations suitable for implementation.`,
              },
            ],
          },
          { signal: controller.signal as unknown },
        );

        clearTimeout(timeoutId);

        // Extract strategy text
        const strategy =
          message.content[0].type === 'text' ? message.content[0].text : '';

        if (!strategy) {
          throw new InternalServerErrorException(
            'Failed to generate strategy - empty response',
          );
        }

        this.logger.log(
          `Strategy generated successfully for company: ${companyId}`,
        );

        return {
          strategy,
          generatedAt: new Date().toISOString(),
        };
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);

      // Determine error type and appropriate HTTP status
      if (errorMsg.includes('timeout') || errorMsg.includes('AbortError')) {
        this.logger.warn(
          `Strategy generation timeout for company: ${companyId}`,
        );
        throw new GatewayTimeoutException(
          'Strategy generation took too long (60s timeout)',
        );
      }

      if (errorMsg.includes('API key') || errorMsg.includes('authentication')) {
        this.logger.error('Anthropic API authentication failed');
        throw new InternalServerErrorException('API configuration error');
      }

      if (errorMsg.includes('validation') || errorMsg.includes('invalid')) {
        this.logger.warn(`Validation error: ${errorMsg}`);
        throw new BadRequestException(errorMsg);
      }

      this.logger.error(`Strategy generation failed: ${errorMsg}`);
      throw new InternalServerErrorException(
        `Failed to generate strategy: ${errorMsg}`,
      );
    }
  }
}
