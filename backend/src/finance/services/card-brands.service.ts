import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreateCardBrandDto,
  UpdateCardBrandDto,
  CardBrandResponseDto,
} from '../dto/card-brands.dto';

@Injectable()
export class CardBrandsService {
  private readonly logger = new Logger(CardBrandsService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all card brands for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
    activeOnly: boolean = true,
  ): Promise<CardBrandResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const query = this.supabaseService.client
        .from('vw_mod_finance_card_brands')
        .select('*')
        .eq('hub_company_id', companyId);

      if (activeOnly) {
        query.eq('is_active', true);
      }

      const { data, error } = await query.order('name');

      if (error) {
        // If table doesn't exist yet, return empty array (graceful fallback)
        if (error.message?.includes('does not exist')) {
          return [];
        }
        this.logger.error(
          `Failed to fetch card brands for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch card brands: ' + error.message,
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
   * Get a single card brand by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<CardBrandResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Card Brand ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_card_brands')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Card brand ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching card brand ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch card brand: ' + error?.message,
      );
    }
  }

  /**
   * Create a new card brand
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createCardBrandDto: CreateCardBrandDto,
  ): Promise<CardBrandResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createCardBrandDto.name) {
        throw new BadRequestException('Card brand name is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('card_brands')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createCardBrandDto,
            is_active: createCardBrandDto.is_active ?? true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create card brand for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create card brand: ' + error.message,
        );
      }

      this.logger.log(
        `Card brand created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating card brand for ${companyId}:`, error);
      throw new BadRequestException(
        'Failed to create card brand: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing card brand
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updateCardBrandDto: UpdateCardBrandDto,
  ): Promise<CardBrandResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Card Brand ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Card brand ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('card_brands')
        .update(updateCardBrandDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update card brand ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update card brand: ' + error.message,
        );
      }

      this.logger.log(
        `Card brand updated: ${id} for company ${companyId}`,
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
        `Error updating card brand ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update card brand: ' + error?.message,
      );
    }
  }

  /**
   * Delete a card brand
   * Double validation before deletion
   */
  async delete(companyId: string, id: string): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Card Brand ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Card brand ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('card_brands')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete card brand ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete card brand: ' + error.message,
        );
      }

      this.logger.log(
        `Card brand deleted: ${id} for company ${companyId}`,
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
        `Error deleting card brand ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete card brand: ' + error?.message,
      );
    }
  }
}
