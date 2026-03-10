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
  CopyType,
  CopyVariation,
  GenerateCopyDto,
  GenerateCopyResponseDto,
} from '@/marketing/dto/copywriter.dto';

/**
 * Copywriter Service
 *
 * Generates AI-powered marketing copy variations for different channels.
 * Creates persuasive, high-conversion marketing messages with mental triggers.
 *
 * Moved from Supabase Edge Function to NestJS backend service
 * to eliminate vendor lock-in and improve type safety.
 */
@Injectable()
export class CopywriterService {
  private readonly logger = new Logger(CopywriterService.name);
  private readonly lovableApiKey: string;
  private readonly lovableApiUrl =
    'https://ai.gateway.lovable.dev/v1/chat/completions';

  /**
   * Copy type friendly names for AI context
   */
  private readonly copyTypeMap: Record<CopyType, string> = {
    [CopyType.FEED]: 'Post para Feed do Instagram',
    [CopyType.STORIES]: 'Stories do Instagram',
    [CopyType.AD]: 'Anúncio Pago (Meta/Google Ads)',
    [CopyType.WHATSAPP]: 'Mensagem de WhatsApp',
    [CopyType.EMAIL]: 'Email Marketing',
  };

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
   * Generate marketing copy variations
   *
   * Creates 3 copy variations with explanations and mental triggers.
   * Saves results to database for future reference and optimization.
   *
   * @param dto Copy generation request
   * @param userId Current user ID
   * @param companyId Current company ID
   * @returns Generated copy variations with metadata
   */
  async generateCopy(
    dto: GenerateCopyDto,
    userId: string,
    companyId: string,
  ): Promise<GenerateCopyResponseDto> {
    const { copyType, objective, productInfo } = dto;

    this.logger.log(
      `Generating copy variations: type=${copyType}, user=${userId}, company=${companyId}`,
    );

    try {
      // Validate input
      this.validateCopyData(dto);

      if (!this.lovableApiKey) {
        throw new InternalServerErrorException(
          'Serviço temporariamente indisponível. Entre em contato com o suporte.',
        );
      }

      // Step 1: Generate copy variations with AI
      const variations = await this.generateCopyVariations(dto);

      // Step 2: Save copies to database
      const savedCopies = await this.saveCopyVariations(
        companyId,
        userId,
        copyType,
        objective,
        productInfo,
        variations,
      );

      const response: GenerateCopyResponseDto = {
        copies: savedCopies,
        count: savedCopies.length,
        generatedAt: new Date().toISOString(),
      };

      this.logger.log(
        `Copy generation completed: ${savedCopies.length} variations saved`,
      );
      return response;
    } catch (error) {
      this.logger.error(
        `Copy generation error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate copy: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Validate copy generation input
   *
   * @param dto Copy data to validate
   * @throws BadRequestException if validation fails
   */
  private validateCopyData(dto: GenerateCopyDto): void {
    if (!dto.copyType || !Object.values(CopyType).includes(dto.copyType)) {
      throw new BadRequestException(
        `Invalid copyType. Must be one of: ${Object.values(CopyType).join(', ')}`,
      );
    }

    if (!dto.objective || dto.objective.trim().length === 0) {
      throw new BadRequestException('objective is required');
    }

    if (!dto.productInfo || dto.productInfo.trim().length === 0) {
      throw new BadRequestException('productInfo is required');
    }
  }

  /**
   * Generate copy variations using Lovable AI
   *
   * @param dto Copy generation request
   * @returns Array of copy variations with explanations and triggers
   */
  private async generateCopyVariations(
    dto: GenerateCopyDto,
  ): Promise<CopyVariation[]> {
    try {
      this.logger.debug(`Calling Lovable AI for copy generation...`);

      const prompt = `Crie 3 variações de copy para:

Tipo: ${this.copyTypeMap[dto.copyType]}
Objetivo: ${dto.objective}
Produto/Oferta: ${dto.productInfo}

Para cada variação, retorne em formato JSON:
- text: o copy completo
- explanation: explicação de 1-2 linhas de por que esse copy funciona
- triggers: array de gatilhos mentais usados (ex: urgência, escassez, prova social)

Retorne apenas o array JSON com as 3 variações.`;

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
                'Você é um especialista em copywriting e marketing digital. Crie textos persuasivos, diretos e com alto potencial de conversão. Use gatilhos mentais apropriados.',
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
        this.logger.error(
          `Lovable AI error: ${response.status} - ${errorData}`,
        );
        throw new InternalServerErrorException(
          `Failed to generate copy: ${response.status}`,
        );
      }

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content;

      if (!aiResponse) {
        throw new InternalServerErrorException(
          'API returned empty response. Try again later.',
        );
      }

      this.logger.debug(`AI response received, parsing variations...`);

      // Parse JSON from AI response
      interface ParsedCopyItem {
        text?: string;
        explanation?: string;
        triggers?: string[];
      }

      let variations: CopyVariation[] = [];
      try {
        const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
        const parsedData = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

        variations = parsedData.map((item: unknown) => {
          const itemData = item as ParsedCopyItem;
          return {
            text: itemData.text || '',
            explanation: itemData.explanation || '',
            triggers: Array.isArray(itemData.triggers) ? itemData.triggers : [],
          };
        });
      } catch (parseError) {
        this.logger.warn(`Failed to parse AI response, using fallback`);
        variations = [
          {
            text: aiResponse,
            explanation: 'Copy gerado pela IA',
            triggers: ['persuasão'],
          },
        ];
      }

      this.logger.log(`Generated ${variations.length} copy variations`);
      return variations;
    } catch (error) {
      this.logger.error(
        `AI analysis error: ${error instanceof Error ? error.message : String(error)}`,
      );

      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to generate copy: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Save copy variations to database
   *
   * Persists generated copies to database for auditing and future optimization.
   *
   * @param companyId Company ID
   * @param userId User ID
   * @param copyType Type of copy
   * @param objective Marketing objective
   * @param productInfo Product information
   * @param variations Copy variations to save
   * @returns Saved copies with metadata
   */
  private async saveCopyVariations(
    companyId: string,
    userId: string,
    copyType: CopyType,
    objective: string,
    productInfo: string,
    variations: CopyVariation[],
  ): Promise<CopyVariation[]> {
    try {
      this.logger.debug(`Saving ${variations.length} copy variations...`);

      const savedCopies: CopyVariation[] = [];

      for (const variation of variations) {
        const { data: savedCopy, error } = await this.supabaseAdmin
          .schema('mod_marketing')
          .from('generated_copies')
          .insert({
            company_id: companyId,
            user_id: userId,
            copy_type: copyType,
            objective,
            product_info: productInfo,
            generated_text: variation.text,
            explanation: variation.explanation,
            tags: variation.triggers || [],
          })
          .select()
          .single();

        if (error) {
          this.logger.warn(`Failed to save copy variation: ${error.message}`);
          continue;
        }

        if (savedCopy) {
          savedCopies.push({
            text: savedCopy.generated_text,
            explanation: savedCopy.explanation,
            triggers: savedCopy.tags || [],
            id: savedCopy.id,
            createdAt: savedCopy.created_at,
          });
        }
      }

      this.logger.log(
        `Saved ${savedCopies.length} copy variations to database`,
      );
      return savedCopies;
    } catch (error) {
      this.logger.warn(
        `Error saving copies: ${error instanceof Error ? error.message : String(error)}`,
      );
      // Don't throw - database save is non-critical, AI response already generated
      return variations;
    }
  }
}
