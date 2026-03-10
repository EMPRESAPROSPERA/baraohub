import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreatePaymentConfigDto,
  UpdatePaymentConfigDto,
  PaymentConfigResponseDto,
} from '../dto/payment-configurations.dto';

@Injectable()
export class PaymentConfigurationsService {
  private readonly logger = new Logger(PaymentConfigurationsService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all payment configurations for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
  ): Promise<PaymentConfigResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_payment_configurations')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at');

      if (error) {
        this.logger.error(
          `Failed to fetch payment configurations for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch payment configurations: ' + error.message,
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
   * Get a single payment configuration by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<PaymentConfigResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Configuration ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_payment_configurations')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Payment configuration ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching payment configuration ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch payment configuration: ' + error?.message,
      );
    }
  }

  /**
   * Create a new payment configuration
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createPaymentConfigDto: CreatePaymentConfigDto,
  ): Promise<PaymentConfigResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createPaymentConfigDto.payment_method_id) {
        throw new BadRequestException('Payment method ID is required');
      }
      if (!createPaymentConfigDto.payment_rule_id) {
        throw new BadRequestException('Payment rule ID is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('payment_configurations')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createPaymentConfigDto,
            is_active: createPaymentConfigDto.is_active ?? true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create payment configuration for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create payment configuration: ' + error.message,
        );
      }

      this.logger.log(
        `Payment configuration created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error creating payment configuration for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to create payment configuration: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing payment configuration
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updatePaymentConfigDto: UpdatePaymentConfigDto,
  ): Promise<PaymentConfigResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Configuration ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Payment configuration ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('payment_configurations')
        .update(updatePaymentConfigDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update payment configuration ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update payment configuration: ' + error.message,
        );
      }

      this.logger.log(
        `Payment configuration updated: ${id} for company ${companyId}`,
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
        `Error updating payment configuration ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update payment configuration: ' + error?.message,
      );
    }
  }

  /**
   * Delete a payment configuration
   * Double validation before deletion
   */
  async delete(companyId: string, id: string): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Configuration ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Payment configuration ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('payment_configurations')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete payment configuration ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete payment configuration: ' + error.message,
        );
      }

      this.logger.log(
        `Payment configuration deleted: ${id} for company ${companyId}`,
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
        `Error deleting payment configuration ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete payment configuration: ' + error?.message,
      );
    }
  }
}
