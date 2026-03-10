import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
  PaymentMethodResponseDto,
} from '../dto/payment-methods.dto';

@Injectable()
export class PaymentMethodsService {
  private readonly logger = new Logger(PaymentMethodsService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all payment methods for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
    activeOnly: boolean = true,
  ): Promise<PaymentMethodResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const query = this.supabaseService.client
        .from('vw_mod_finance_payment_methods')
        .select('*')
        .eq('hub_company_id', companyId);

      if (activeOnly) {
        query.eq('is_active', true);
      }

      const { data, error } = await query.order('name');

      if (error) {
        this.logger.error(
          `Failed to fetch payment methods for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch payment methods: ' + error.message,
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
   * Get a single payment method by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<PaymentMethodResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Method ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_payment_methods')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Payment method ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching payment method ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch payment method: ' + error?.message,
      );
    }
  }

  /**
   * Create a new payment method
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createPaymentMethodDto: CreatePaymentMethodDto,
  ): Promise<PaymentMethodResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createPaymentMethodDto.code) {
        throw new BadRequestException('Payment method code is required');
      }
      if (!createPaymentMethodDto.name) {
        throw new BadRequestException('Payment method name is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('payment_methods')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createPaymentMethodDto,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create payment method for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create payment method: ' + error.message,
        );
      }

      this.logger.log(
        `Payment method created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error creating payment method for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to create payment method: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing payment method
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updatePaymentMethodDto: UpdatePaymentMethodDto,
  ): Promise<PaymentMethodResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Method ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Payment method ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('payment_methods')
        .update(updatePaymentMethodDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update payment method ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update payment method: ' + error.message,
        );
      }

      this.logger.log(
        `Payment method updated: ${id} for company ${companyId}`,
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
        `Error updating payment method ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update payment method: ' + error?.message,
      );
    }
  }

  /**
   * Delete a payment method
   * Double validation before deletion
   */
  async delete(companyId: string, id: string): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Payment Method ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Payment method ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('payment_methods')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete payment method ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete payment method: ' + error.message,
        );
      }

      this.logger.log(
        `Payment method deleted: ${id} for company ${companyId}`,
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
        `Error deleting payment method ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete payment method: ' + error?.message,
      );
    }
  }
}
