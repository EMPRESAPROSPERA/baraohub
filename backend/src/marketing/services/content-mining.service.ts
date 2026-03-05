import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import {
  ContentMiningResultDto,
  MineContentDto,
  MineContentResponseDto,
} from '@/marketing/dto/content-mining.dto';

/**
 * Content Mining Service
 *
 * Handles marketing content trend analysis refactored from Supabase Edge Function:
 * - Analyze marketing trends for a niche
 * - Identify successful content formats
 * - Extract performance metrics and hooks
 * - Save results for future reference
 */
@Injectable()
export class ContentMiningService {
  private readonly logger = new Logger(ContentMiningService.name);
  private readonly lovableApiKey: string;
  private readonly lovableApiUrl =
    'https://ai.gateway.lovable.dev/v1/chat/completions';

  constructor(
    private readonly configService: ConfigService,
    @Inject('SupabaseClient') private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.lovableApiKey = this.configService.get<string>('LOVABLE_API_KEY', '');

    if (!this.lovableApiKey) {
      this.logger.warn(
        '⚠️ LOVABLE_API_KEY not configured - AI features disabled',
      );
    }
  }

  /**
   * Mine marketing content trends
   *
   * Analyzes marketing trends for a specific niche using AI.
   * Identifies successful content formats, hooks, and performance metrics.
   * Saves results to database for future reference.
   *
   * @param dto Mine content request
   * @param userId Current user ID
   * @returns Mine content response with trend analysis
   */
  async mineContent(
    dto: MineContentDto,
    userId: string,
  ): Promise<MineContentResponseDto> {
    const { searchTerm } = dto;

    try {
      this.logger.log(`Mining content trends for: ${searchTerm}`);

      if (!searchTerm || searchTerm.trim().length === 0) {
        throw new BadRequestException('Search term is required');
      }

      if (!this.lovableApiKey) {
        throw new InternalServerErrorException(
          'Serviço temporariamente indisponível. Entre em contato com o suporte.',
        );
      }

      // Step 1: Call Lovable AI for trend analysis
      const results = await this.analyzeTrendsWithAi(searchTerm);

      // Step 2: Get user's company for logging
      const { data: profile } = await this.supabaseAdmin
        .from('core_profiles')
        .select('company_id')
        .eq('user_id', userId)
        .maybeSingle();

      const companyId = profile?.company_id;

      // Step 3: Save results to database (non-blocking)
      if (companyId) {
        this.saveResultsAsync(searchTerm, userId, companyId, results).catch(
          (error) => {
            this.logger.warn(
              `Failed to save content mining results: ${error.message}`,
            );
          },
        );
      }

      this.logger.log(`Content mining completed for: ${searchTerm}`);

      return {
        success: true,
        searchTerm,
        results,
        analyzedAt: new Date().toISOString(),
        message: `${results.length} successful content trends identified`,
      };
    } catch (error) {
      this.logger.error(`Mine content error: ${error.message}`);

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to mine content: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Analyze trends using Lovable AI
   *
   * @param searchTerm Niche/search term
   * @returns Array of content mining results
   */
  private async analyzeTrendsWithAi(
    searchTerm: string,
  ): Promise<ContentMiningResultDto[]> {
    try {
      this.logger.debug(`Calling Lovable AI for trend analysis...`);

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
                'Você é um especialista em marketing digital e análise de tendências. Identifique formatos de conteúdo viral e estratégias de alta performance.',
            },
            {
              role: 'user',
              content: `Analise tendências de marketing digital para o nicho: "${searchTerm}"

Retorne 3 exemplos de conteúdos/estratégias de sucesso em formato JSON:
- platform: plataforma (Instagram, TikTok, Meta Ads, Google Ads)
- type: tipo de conteúdo (Reels, Stories, Carrossel, Vídeo Curto, Anúncio)
- description: descrição do conteúdo
- performance: métrica principal (ex: "2.3M visualizações", "ROAS 4.5x")
- engagement: taxa de engajamento (ex: "15.2% CTR")
- hook: gancho/copy usado
- why_works: explicação de 1-2 linhas de por que funciona
- reference_url: URL de exemplo/referência da plataforma onde esse tipo de conteúdo seria encontrado (use URLs reais de exemplo como instagram.com/reel/exemplo, tiktok.com/@usuario/video/123, etc)

Retorne apenas o array JSON com os 3 resultados.`,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        this.logger.error(
          `Lovable AI error: ${response.status} - ${errorData}`,
        );
        throw new InternalServerErrorException(
          `Failed to analyze trends: ${response.status}`,
        );
      }

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content;

      if (!aiResponse) {
        throw new InternalServerErrorException(
          'API returned empty response. Try again later.',
        );
      }

      this.logger.debug(`AI response received, parsing results...`);

      // Parse JSON from AI response
      let results: ContentMiningResultDto[] = [];
      try {
        const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
        const parsedData = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

        // Map snake_case from AI to camelCase
        results = parsedData.map((item: unknown) => {
          const data = item as Record<string, unknown>;
          return {
            platform: data.platform,
            type: data.type,
            description: data.description,
            performance: data.performance,
            engagement: data.engagement,
            hook: data.hook,
            whyWorks: data.why_works,
            referenceUrl: data.reference_url,
          };
        });
      } catch (parseError) {
        this.logger.warn(
          `Failed to parse AI response, returning empty results`,
        );
        results = [];
      }

      this.logger.log(`Successfully analyzed ${results.length} content trends`);
      return results;
    } catch (error) {
      this.logger.error(
        `AI analysis error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to analyze trends: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Save content mining results to database (non-blocking)
   *
   * @param searchTerm Search term
   * @param userId User ID
   * @param companyId Company ID
   * @param results Content mining results
   */
  private async saveResultsAsync(
    searchTerm: string,
    userId: string,
    companyId: string,
    results: ContentMiningResultDto[],
  ): Promise<void> {
    try {
      this.logger.debug(`Saving content mining results to database...`);

      const { error } = await this.supabaseAdmin
        .schema('mod_marketing')
        .from('content_mining')
        .insert({
          company_id: companyId,
          user_id: userId,
          search_term: searchTerm,
          results: results,
          created_at: new Date().toISOString(),
        });

      if (error) {
        throw error;
      }

      this.logger.log(`Results saved successfully`);
    } catch (error) {
      this.logger.error(
        `Error saving results: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw error;
    }
  }
}
