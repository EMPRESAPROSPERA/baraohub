import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreatePaymentRuleDto,
  UpdatePaymentRuleDto,
  PaymentRuleResponseDto,
} from '../dto/payment-rules.dto';

@Injectable()
export class PaymentRulesService {
  private readonly logger = new Logger(PaymentRulesService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all payment rules for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
    activeOnly: boolean = true,
  ): Promise<PaymentRuleResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const query = this.supabaseService.client
        .from('vw_mod_finance_payment_rules')
        .select('*')
        .eq('hub_company_id', companyId);

      if (activeOnly) {
        query.eq('is_active', true);
      }

      const { data, error } = await query
        .order('installments')
        .order('days_interval');

      if (error) {
        this.logger.error(
          `Failed to fetch payment rules for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch payment rules: ' + error.message,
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
   * Get a single payment rule by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<PaymentRuleResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Rule ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_payment_rules')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Payment rule ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching payment rule ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch payment rule: ' + error?.message,
      );
    }
  }

  /**
   * Create a new payment rule
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createPaymentRuleDto: CreatePaymentRuleDto,
  ): Promise<PaymentRuleResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createPaymentRuleDto.code) {
        throw new BadRequestException('Payment rule code is required');
      }
      if (!createPaymentRuleDto.name) {
        throw new BadRequestException('Payment rule name is required');
      }
      if (createPaymentRuleDto.installments === undefined || createPaymentRuleDto.installments === null) {
        throw new BadRequestException('Installments count is required');
      }
      if (createPaymentRuleDto.days_interval === undefined || createPaymentRuleDto.days_interval === null) {
        throw new BadRequestException('Days interval is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('payment_rules')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createPaymentRuleDto,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create payment rule for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create payment rule: ' + error.message,
        );
      }

      this.logger.log(
        `Payment rule created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error creating payment rule for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to create payment rule: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing payment rule
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updatePaymentRuleDto: UpdatePaymentRuleDto,
  ): Promise<PaymentRuleResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Rule ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Payment rule ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('payment_rules')
        .update(updatePaymentRuleDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update payment rule ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update payment rule: ' + error.message,
        );
      }

      this.logger.log(
        `Payment rule updated: ${id} for company ${companyId}`,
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
        `Error updating payment rule ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update payment rule: ' + error?.message,
      );
    }
  }

  /**
   * Delete a payment rule
   * Double validation before deletion
   */
  async delete(companyId: string, id: string): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Rule ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Payment rule ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('payment_rules')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete payment rule ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete payment rule: ' + error.message,
        );
      }

      this.logger.log(
        `Payment rule deleted: ${id} for company ${companyId}`,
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
        `Error deleting payment rule ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete payment rule: ' + error?.message,
      );
    }
  }
}
