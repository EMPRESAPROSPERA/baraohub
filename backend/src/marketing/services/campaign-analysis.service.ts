import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Anthropic } from '@anthropic-ai/sdk';

/**
 * Campaign Analysis Metrics
 */
export interface CampaignMetrics {
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  conversion_rate: number;
}

/**
 * Campaign Data Input
 */
export interface CampaignData {
  campaign_id: string;
  views: number;
  clicks: number;
  conversions: number;
  spend: number;
}

/**
 * Campaign Analysis Result
 */
export interface CampaignAnalysisResult {
  campaign_id: string;
  metrics: CampaignMetrics;
  summary: string;
  recommendations: string[];
  analyzed_at: string;
}

/**
 * Campaign Analysis Service
 *
 * Analyzes marketing campaign performance using Claude AI.
 * Calculates metrics (CTR, CPC, CPA, ROAS, conversion_rate) and
 * provides AI-powered insights and recommendations.
 *
 * Moved from Supabase Edge Function to NestJS backend service
 * to eliminate vendor lock-in.
 */
@Injectable()
export class CampaignAnalysisService {
  private readonly logger = new Logger(CampaignAnalysisService.name);
  private readonly client: Anthropic;
  private readonly timeout = 60000; // 60 seconds for Claude API

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'ANTHROPIC_API_KEY environment variable is not configured. AI features disabled.',
      );
    } else {
      this.client = new Anthropic({ apiKey });
    }
  }

  /**
   * Analyze campaign performance with AI insights
   *
   * @param data Campaign data (campaign_id, views, clicks, conversions, spend)
   * @returns Campaign analysis with metrics, summary, and recommendations
   */
  async analyzeCampaign(data: CampaignData): Promise<CampaignAnalysisResult> {
    this.logger.debug(`Analyzing campaign: ${data.campaign_id}`);

    // Validate input
    this.validateCampaignData(data);

    // Calculate metrics
    const metrics = this.calculateMetrics(data);
    this.logger.debug(`Calculated metrics for ${data.campaign_id}:`, metrics);

    // Generate AI analysis
    try {
      const analysisText = await this.generateAnalysis(data, metrics);
      const recommendations = this.extractRecommendations(analysisText);

      const result: CampaignAnalysisResult = {
        campaign_id: data.campaign_id,
        metrics,
        summary: analysisText,
        recommendations,
        analyzed_at: new Date().toISOString(),
      };

      this.logger.log(`Successfully analyzed campaign: ${data.campaign_id}`);
      return result;
    } catch (error) {
      this.logger.error(`Error analyzing campaign ${data.campaign_id}:`, error);
      throw this.handleError(error);
    }
  }

  /**
   * Validate campaign input data
   *
   * @param data Campaign data to validate
   * @throws BadRequestException if validation fails
   */
  private validateCampaignData(data: CampaignData): void {
    if (!data.campaign_id) {
      throw new BadRequestException('campaign_id is required');
    }

    if (
      data.views === undefined ||
      data.clicks === undefined ||
      data.conversions === undefined ||
      data.spend === undefined
    ) {
      throw new BadRequestException(
        'All fields are required: campaign_id, views, clicks, conversions, spend',
      );
    }

    // Validate numeric fields are non-negative
    if (
      data.views < 0 ||
      data.clicks < 0 ||
      data.conversions < 0 ||
      data.spend < 0
    ) {
      throw new BadRequestException('All numeric fields must be non-negative');
    }

    // Validate logical constraints
    if (data.clicks > data.views) {
      throw new BadRequestException('clicks cannot be greater than views');
    }

    if (data.conversions > data.clicks) {
      throw new BadRequestException(
        'conversions cannot be greater than clicks',
      );
    }
  }

  /**
   * Calculate campaign metrics from raw data
   *
   * CTR (Click-Through Rate) = clicks / views
   * CPC (Cost Per Click) = spend / clicks
   * CPA (Cost Per Acquisition) = spend / conversions
   * ROAS (Return on Ad Spend) = (conversions * 100) / spend
   * Conversion Rate = conversions / clicks
   *
   * @param data Campaign data
   * @returns Calculated metrics
   */
  private calculateMetrics(data: CampaignData): CampaignMetrics {
    return {
      ctr: data.views > 0 ? data.clicks / data.views : 0,
      cpc: data.clicks > 0 ? data.spend / data.clicks : 0,
      cpa: data.conversions > 0 ? data.spend / data.conversions : 0,
      roas: data.spend > 0 ? (data.conversions * 100) / data.spend : 0,
      conversion_rate: data.clicks > 0 ? data.conversions / data.clicks : 0,
    };
  }

  /**
   * Generate AI analysis using Claude API
   *
   * @param data Campaign data
   * @param metrics Calculated metrics
   * @returns Analysis text from Claude
   */
  private async generateAnalysis(
    data: CampaignData,
    metrics: CampaignMetrics,
  ): Promise<string> {
    if (!this.client) {
      throw new InternalServerErrorException(
        'Anthropic API key not configured',
      );
    }

    const prompt = `Analyze the following marketing campaign performance data and provide actionable recommendations:

Campaign ID: ${data.campaign_id}
Views: ${data.views}
Clicks: ${data.clicks}
Conversions: ${data.conversions}
Spend: R$ ${data.spend.toFixed(2)}

Calculated Metrics:
- Click-Through Rate (CTR): ${(metrics.ctr * 100).toFixed(2)}%
- Cost Per Click (CPC): R$ ${metrics.cpc.toFixed(2)}
- Cost Per Acquisition (CPA): R$ ${metrics.cpa.toFixed(2)}
- Return on Ad Spend (ROAS): ${metrics.roas.toFixed(2)}x
- Conversion Rate: ${(metrics.conversion_rate * 100).toFixed(2)}%

Please provide:
1. Overall Performance Assessment (strengths and weaknesses)
2. Key Insights from the metrics
3. Specific Recommendations for improvement
4. Budget optimization suggestions
5. Next steps for campaign optimization

Format your analysis as clear, actionable bullet points.`;

    try {
      const message = (await Promise.race([
        this.client.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1500,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error('Claude API timeout')),
            this.timeout,
          ),
        ),
      ])) as any;

      interface ContentBlock {
        type?: string;
        text?: string;
      }

      interface ClaudeMessage {
        content?: ContentBlock[];
      }

      const msg = message as ClaudeMessage;
      const textContent = msg.content?.find((block: unknown) => {
        const blockData = block as ContentBlock;
        return blockData.type === 'text';
      }) as ContentBlock | undefined;

      if (!textContent || textContent.type !== 'text') {
        throw new Error('No text content in Claude response');
      }

      return textContent.text || '';
    } catch (error) {
      const err = error;
      if (err.message === 'Claude API timeout') {
        throw new Error('Claude API request timeout after 60 seconds');
      }
      throw error;
    }
  }

  /**
   * Extract recommendations from analysis text
   *
   * Extracts lines starting with bullet points or numbers
   *
   * @param analysisText Full analysis text from Claude
   * @returns Array of recommendation strings
   */
  private extractRecommendations(analysisText: string): string[] {
    const lines = analysisText.split('\n');
    const recommendations: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      // Match lines starting with bullet points (-, •, *) or numbers (1., 2., etc)
      if (trimmed.match(/^[-•*]\s/) || trimmed.match(/^\d+\.\s/)) {
        // Remove the bullet point or number prefix
        const cleaned = trimmed.replace(/^[-•*]\s/, '').replace(/^\d+\.\s/, '');
        if (cleaned) {
          recommendations.push(cleaned);
        }
      }
    }

    // If no recommendations extracted, return full text as single recommendation
    return recommendations.length > 0 ? recommendations : [analysisText];
  }

  /**
   * Handle errors and map to HTTP status codes
   *
   * @param error The error that occurred
   * @returns Appropriate exception for the error type
   */
  private handleError(error: unknown): Error {
    if (error instanceof BadRequestException) {
      return error;
    }

    interface ErrorLike {
      message?: string;
    }

    const err = error as ErrorLike;
    const message = err?.message || 'Unknown error';

    // API configuration errors
    if (message.includes('API key') || message.includes('authentication')) {
      this.logger.error('API configuration error:', message);
      return new InternalServerErrorException(
        'API configuration error. Please check ANTHROPIC_API_KEY.',
      );
    }

    // Timeout errors
    if (
      message.includes('timeout') ||
      message.includes('ETIMEDOUT') ||
      message.includes('ReadTimeout')
    ) {
      this.logger.error('Timeout error:', message);
      return new InternalServerErrorException(
        'Request timeout - analysis took too long. Please try again.',
      );
    }

    // Network/connection errors
    if (
      message.includes('ECONNREFUSED') ||
      message.includes('ENOTFOUND') ||
      message.includes('Network')
    ) {
      this.logger.error('Network error:', message);
      return new InternalServerErrorException(
        'Network error - unable to connect to API',
      );
    }

    // Generic error
    this.logger.error('Unexpected error in campaign analysis:', error);
    return new InternalServerErrorException(
      'Failed to analyze campaign. Please try again.',
    );
  }
}
