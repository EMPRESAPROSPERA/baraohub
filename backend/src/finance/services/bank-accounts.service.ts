import {
  Injectable,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreateBankAccountDto,
  UpdateBankAccountDto,
  BankAccountResponseDto,
} from '../dto/bank-accounts.dto';

@Injectable()
export class BankAccountsService {
  private readonly logger = new Logger(BankAccountsService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all bank accounts for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
    activeOnly: boolean = true,
  ): Promise<BankAccountResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const query = this.supabaseService.client
        .from('vw_mod_finance_bank_accounts')
        .select('*')
        .eq('hub_company_id', companyId);

      if (activeOnly) {
        query.eq('is_active', true);
      }

      const { data, error } = await query.order('bank_name');

      if (error) {
        this.logger.error(
          `Failed to fetch bank accounts for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch bank accounts: ' + error.message,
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
   * Get a single bank account by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<BankAccountResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Account ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_bank_accounts')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Bank account ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching bank account ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch bank account: ' + error?.message,
      );
    }
  }

  /**
   * Create a new bank account
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createBankAccountDto: CreateBankAccountDto,
  ): Promise<BankAccountResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createBankAccountDto.bank_name) {
        throw new BadRequestException('Bank name is required');
      }
      if (!createBankAccountDto.account_number) {
        throw new BadRequestException('Account number is required');
      }
      if (!createBankAccountDto.account_type) {
        throw new BadRequestException('Account type is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('bank_accounts')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createBankAccountDto,
            current_balance: createBankAccountDto.initial_balance || 0,
            is_active: createBankAccountDto.is_active ?? true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create bank account for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create bank account: ' + error.message,
        );
      }

      this.logger.log(
        `Bank account created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating bank account for ${companyId}:`, error);
      throw new BadRequestException(
        'Failed to create bank account: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing bank account
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updateBankAccountDto: UpdateBankAccountDto,
  ): Promise<BankAccountResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Account ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Bank account ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('bank_accounts')
        .update(updateBankAccountDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update bank account ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update bank account: ' + error.message,
        );
      }

      this.logger.log(
        `Bank account updated: ${id} for company ${companyId}`,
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
        `Error updating bank account ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update bank account: ' + error?.message,
      );
    }
  }

  /**
   * Delete a bank account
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
          `Bank account ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('bank_accounts')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete bank account ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete bank account: ' + error.message,
        );
      }

      this.logger.log(
        `Bank account deleted: ${id} for company ${companyId}`,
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
        `Error deleting bank account ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete bank account: ' + error?.message,
      );
    }
  }
}
