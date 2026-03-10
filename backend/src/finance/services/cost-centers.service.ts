import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreateCostCenterDto,
  UpdateCostCenterDto,
  CostCenterResponseDto,
} from '../dto/cost-centers.dto';

@Injectable()
export class CostCentersService {
  private readonly logger = new Logger(CostCentersService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * Get all cost centers for a company
   * Implements multi-tenant isolation at backend level
   */
  async findByCompany(
    companyId: string,
    activeOnly: boolean = true,
  ): Promise<CostCenterResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const query = this.supabaseService.client
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .eq('hub_company_id', companyId);

      if (activeOnly) {
        query.eq('is_active', true);
      }

      const { data, error } = await query.order('code');

      if (error) {
        this.logger.error(
          `Failed to fetch cost centers for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch cost centers: ' + error.message,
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
   * Get a single cost center by ID
   * Validates ownership (company isolation)
   */
  async findById(
    companyId: string,
    id: string,
  ): Promise<CostCenterResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Cost Center ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Cost center ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching cost center ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch cost center: ' + error?.message,
      );
    }
  }

  /**
   * Create a new cost center
   * Forces hub_company_id to prevent assignment to wrong company
   */
  async create(
    companyId: string,
    createCostCenterDto: CreateCostCenterDto,
  ): Promise<CostCenterResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      // Validate required fields
      if (!createCostCenterDto.code) {
        throw new BadRequestException('Cost center code is required');
      }
      if (!createCostCenterDto.name) {
        throw new BadRequestException('Cost center name is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('cost_centers')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend, cannot be overridden
            ...createCostCenterDto,
            is_active: true,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create cost center for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create cost center: ' + error.message,
        );
      }

      this.logger.log(
        `Cost center created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating cost center for ${companyId}:`, error);
      throw new BadRequestException(
        'Failed to create cost center: ' + error?.message,
      );
    }
  }

  /**
   * Update an existing cost center
   * Double validation: check ID exists AND belongs to company
   */
  async update(
    companyId: string,
    id: string,
    updateCostCenterDto: UpdateCostCenterDto,
  ): Promise<CostCenterResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Cost Center ID are required');
    }

    try {
      // First, verify ownership (double security layer)
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Cost center ${id} not found for company ${companyId}`,
        );
      }

      // Update with double validation
      const { data, error } = await this.supabaseService.client
        .from('cost_centers')
        .update(updateCostCenterDto)
        .eq('id', id)
        .eq('hub_company_id', companyId) // ← Double security check
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to update cost center ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to update cost center: ' + error.message,
        );
      }

      this.logger.log(
        `Cost center updated: ${id} for company ${companyId}`,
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
        `Error updating cost center ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to update cost center: ' + error?.message,
      );
    }
  }

  /**
   * Delete a cost center
   * Double validation before deletion
   */
  async delete(companyId: string, id: string): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Cost Center ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Cost center ${id} not found for company ${companyId}`,
        );
      }

      // Delete with double validation
      const { error } = await this.supabaseService.client
        .from('cost_centers')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId); // ← Double security check

      if (error) {
        this.logger.error(
          `Failed to delete cost center ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete cost center: ' + error.message,
        );
      }

      this.logger.log(
        `Cost center deleted: ${id} for company ${companyId}`,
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
        `Error deleting cost center ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete cost center: ' + error?.message,
      );
    }
  }
}
