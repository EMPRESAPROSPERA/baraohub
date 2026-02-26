import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient } from '@supabase/supabase-js';
import { AdaptHookDto, AdaptHookResponseDto, CompanyContextDto } from '../dto/adapt-hook.dto';

/**
 * Marketing AI Service
 *
 * Handles AI-powered marketing operations refactored from Supabase Edge Function:
 * - Adapt hooks/headlines to company context using Lovable AI
 * - Extract company context from database
 * - Handle authentication and authorization
 */
@Injectable()
export class MarketingAiService {
  private readonly logger = new Logger(MarketingAiService.name);
  private readonly lovableApiKey: string;
  private readonly lovableApiUrl = 'https://ai.gateway.lovable.dev/v1/chat/completions';

  constructor(
    private readonly configService: ConfigService,
    private readonly supabaseAdmin: SupabaseClient,
  ) {
    this.lovableApiKey = this.configService.get<string>('LOVABLE_API_KEY', '');

    if (!this.lovableApiKey) {
      this.logger.warn('⚠️ LOVABLE_API_KEY not configured - AI features disabled');
    }
  }

  /**
   * Adapt hook to company context
   *
   * Uses Lovable AI to adapt marketing hooks/headlines to specific company context.
   * Automatically extracts company information from database.
   *
   * **Company Context Resolution**:
   * 1. Try RPC function (ideal)
   * 2. Fallback to admin check + first company (superadmin)
   * 3. Fallback to legacy company link table
   *
   * @param dto Adapt hook request
   * @param userId Current user ID
   * @param authToken Supabase auth token
   * @returns Adapted hook response
   */
  async adaptHook(
    dto: AdaptHookDto,
    userId: string,
    authToken?: string,
  ): Promise<AdaptHookResponseDto> {
    const { hook } = dto;

    try {
      this.logger.log(`Adapting hook for user: ${userId}`);

      if (!hook || hook.trim().length === 0) {
        throw new BadRequestException('Hook não fornecido');
      }

      if (!this.lovableApiKey) {
        throw new InternalServerErrorException(
          'Serviço temporariamente indisponível. Entre em contato com o suporte.'
        );
      }

      // Step 1: Resolve company ID using multi-fallback approach
      const companyId = await this.resolveCompanyId(userId, authToken);

      if (!companyId) {
        throw new ForbiddenException(
          'Não foi possível identificar sua empresa. Verifique suas permissões.'
        );
      }

      this.logger.debug(`Resolved company ID: ${companyId}`);

      // Step 2: Fetch company context
      const companyContext = await this.fetchCompanyContext(companyId);

      // Step 3: Adapt hook using AI
      const adaptedHook = await this.callLovableAi(hook, companyContext);

      this.logger.log(`Hook adapted successfully for company: ${companyId}`);

      return {
        success: true,
        adaptedHook,
      };
    } catch (error) {
      this.logger.error(`Adapt hook error: ${error.message}`);

      // Re-throw known exceptions
      if (
        error instanceof BadRequestException ||
        error instanceof ForbiddenException ||
        error instanceof InternalServerErrorException ||
        error instanceof HttpException
      ) {
        throw error;
      }

      // Handle generic error with user-friendly message
      const userMessage =
        error instanceof Error && error.message === 'Hook não fornecido'
          ? 'Nenhum conteúdo foi fornecido para adaptação.'
          : 'Não foi possível adaptar o conteúdo agora. Tente novamente em alguns minutos.';

      throw new InternalServerErrorException(userMessage);
    }
  }

  /**
   * Resolve company ID using multi-fallback approach
   *
   * 1. Try RPC function (ideal)
   * 2. Fallback: Admin check + first company
   * 3. Fallback: Legacy company link table
   *
   * @param userId User ID
   * @param authToken Auth token
   * @returns Company ID or null
   */
  private async resolveCompanyId(userId: string, authToken?: string): Promise<string | null> {
    try {
      // Step 1: Try RPC function (ideal)
      this.logger.debug('Attempting to resolve company via RPC...');

      const { data: rpcId, error: rpcError } = await this.supabaseAdmin.rpc(
        'get_current_user_company_id'
      );

      if (!rpcError && rpcId) {
        this.logger.debug(`Company ID resolved via RPC: ${rpcId}`);
        return rpcId;
      }

      // Step 2: Fallback - Check if user is admin
      this.logger.debug('Attempting admin fallback...');

      const { data: profile } = await this.supabaseAdmin
        .from('core_profiles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (['superadmin', 'admin', 'admin_grupo'].includes(profile?.role || '')) {
        this.logger.debug('User is admin, fetching first active company...');

        const { data: anyCompany } = await this.supabaseAdmin
          .from('core_hub_companies')
          .select('id')
          .eq('status', 'active')
          .limit(1)
          .maybeSingle();

        if (anyCompany) {
          this.logger.debug(`Company ID resolved via admin: ${anyCompany.id}`);
          return anyCompany.id;
        }
      }

      // Step 3: Fallback - Legacy company link table
      this.logger.debug('Attempting legacy company link fallback...');

      const { data: linkCompany } = await this.supabaseAdmin
        .from('core_user_companies')
        .select('company_id')
        .eq('user_id', userId)
        .eq('is_default', true)
        .maybeSingle();

      if (linkCompany) {
        this.logger.debug(`Company ID resolved via legacy link: ${linkCompany.company_id}`);
        return linkCompany.company_id;
      }

      this.logger.error(`Failed to resolve company ID for user ${userId}`);
      return null;
    } catch (error) {
      this.logger.error(
        `Error resolving company ID: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return null;
    }
  }

  /**
   * Fetch company context for adaptation
   *
   * @param companyId Company ID
   * @returns Company context or null
   */
  private async fetchCompanyContext(companyId: string): Promise<CompanyContextDto | null> {
    try {
      const { data: companyData, error } = await this.supabaseAdmin
        .from('core_hub_companies')
        .select('legal_name, trade_name, metadata')
        .eq('id', companyId)
        .maybeSingle();

      if (error || !companyData) {
        this.logger.warn(`Could not fetch company context: ${error?.message || 'Not found'}`);
        return null;
      }

      return {
        legalName: companyData.legal_name || 'Empresa',
        tradeName: companyData.trade_name || companyData.legal_name || 'Empresa',
        segment: companyData.metadata?.segment || 'não especificado',
        description: companyData.metadata?.description || 'não especificada',
      };
    } catch (error) {
      this.logger.error(
        `Error fetching company context: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
      return null;
    }
  }

  /**
   * Call Lovable AI API for hook adaptation
   *
   * @param hook Original hook
   * @param context Company context
   * @returns Adapted hook
   */
  private async callLovableAi(
    hook: string,
    context: CompanyContextDto | null
  ): Promise<string> {
    try {
      this.logger.debug('Calling Lovable AI API...');

      // Build company context string
      const companyContext = context
        ? `Empresa: ${context.tradeName}, Segmento: ${context.segment}, Descrição: ${context.description}`
        : 'Contexto da empresa não disponível';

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
                'Você é um especialista em copywriting e marketing digital. Adapte hooks de conteúdo para negócios específicos mantendo a essência do que funciona.',
            },
            {
              role: 'user',
              content: `Adapte o seguinte hook para o contexto do negócio abaixo.

HOOK ORIGINAL:
"${hook}"

CONTEXTO DO NEGÓCIO:
${companyContext}

INSTRUÇÕES:
- Mantenha a estrutura e o padrão que funciona do hook original
- Adapte palavras-chave, produtos/serviços e tom de voz para o segmento da empresa
- Se o contexto da empresa não for claro, faça adaptações genéricas mas que melhorem o hook original
- Retorne APENAS o hook adaptado, sem explicações ou formatação extra
- Máximo de 2-3 linhas`,
            },
          ],
        }),
      });

      // Handle rate limiting
      if (response.status === 429) {
        throw new HttpException(
          'Muitas solicitações. Por favor, aguarde alguns instantes e tente novamente.',
          HttpStatus.TOO_MANY_REQUESTS
        );
      }

      // Handle payment required (out of credits)
      if (response.status === 402) {
        throw new HttpException(
          'Créditos de IA esgotados. Entre em contato com o suporte.',
          HttpStatus.PAYMENT_REQUIRED
        );
      }

      if (!response.ok) {
        const errorData = await response.text();
        this.logger.error(`Lovable API error: ${response.status} - ${errorData}`);
        throw new InternalServerErrorException(
          'Erro ao processar adaptação. Tente novamente em alguns minutos.'
        );
      }

      const data = await response.json();
      const adaptedHook = data.choices?.[0]?.message?.content?.trim();

      if (!adaptedHook) {
        throw new InternalServerErrorException(
          'API returned empty response. Try again later.'
        );
      }

      this.logger.log('Hook adapted successfully via Lovable AI');
      return adaptedHook;
    } catch (error) {
      this.logger.error(
        `Lovable AI error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );

      // Re-throw known exceptions
      if (
        error instanceof InternalServerErrorException ||
        error instanceof HttpException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Erro ao adaptar hook: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
