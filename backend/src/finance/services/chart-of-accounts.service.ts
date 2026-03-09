import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreateChartAccountDto,
  UpdateChartAccountDto,
  ChartAccountResponseDto,
} from '../dto/chart-of-accounts.dto';

@Injectable()
export class ChartOfAccountsService {
  private readonly logger = new Logger(ChartOfAccountsService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all chart accounts for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
    activeOnly: boolean = true,
  ): Promise<ChartAccountResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const query = this.supabaseService.client
        .from('vw_mod_finance_chart_accounts')
        .select('*')
        .eq('hub_company_id', companyId);

      if (activeOnly) {
        query.eq('is_active', true);
      }

      const { data, error } = await query.order('code');

      if (error) {
        this.logger.error(
          `Failed to fetch chart accounts for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch chart accounts: ' + error.message,
        );
      }

      return data || [];
    } catch (error) {
      this.logger.error(
        `Error in findByCompany for ${companyId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Get a single chart account by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<ChartAccountResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Account ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_chart_accounts')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Chart account ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching chart account ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch chart account: ' + error?.message,
      );
    }
  }

  /**
   * Create a new chart account
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createChartAccountDto: CreateChartAccountDto,
  ): Promise<ChartAccountResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createChartAccountDto.code) {
        throw new BadRequestException('Account code is required');
      }
      if (!createChartAccountDto.name) {
        throw new BadRequestException('Account name is required');
      }
      if (!createChartAccountDto.type) {
        throw new BadRequestException('Account type is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('chart_of_accounts')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createChartAccountDto,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create chart account for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create chart account: ' + error.message,
        );
      }

      this.logger.log(
        `Chart account created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating chart account for ${companyId}:`, error);
      throw new BadRequestException(
        'Failed to create chart account: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing chart account
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updateChartAccountDto: UpdateChartAccountDto,
  ): Promise<ChartAccountResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Account ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Chart account ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('chart_of_accounts')
        .update(updateChartAccountDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update chart account ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update chart account: ' + error.message,
        );
      }

      this.logger.log(
        `Chart account updated: ${id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Error updating chart account ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update chart account: ' + error?.message,
      );
    }
  }

  /**
   * Delete a chart account
   * Double validation before deletion
   */
  async delete(companyId: string, id: string): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Account ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Chart account ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('chart_of_accounts')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete chart account ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete chart account: ' + error.message,
        );
      }

      this.logger.log(
        `Chart account deleted: ${id} for company ${companyId}`,
      );
      return { success: true };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Error deleting chart account ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete chart account: ' + error?.message,
      );
    }
  }
}
