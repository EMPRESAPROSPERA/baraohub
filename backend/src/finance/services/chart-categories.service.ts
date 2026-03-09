import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { SupabaseService } from '@/common/supabase/supabase.service';
import {
  CreateChartCategoryDto,
  ChartCategoryResponseDto,
  CreateChartSubcategoryDto,
  ChartSubcategoryResponseDto,
} from '../dto/chart-of-accounts.dto';

@Injectable()
export class ChartCategoriesService {
  private readonly logger = new Logger(ChartCategoriesService.name);

  constructor(private readonly supabaseService: SupabaseService) {}

  // ============= CATEGORIES =============

  /**
   * Get all chart categories for a company
   */
  async findCategoriesByCompany(
    companyId: string,
  ): Promise<ChartCategoryResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_chart_categories')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) {
        this.logger.error(
          `Failed to fetch chart categories for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch chart categories: ' + error.message,
        );
      }

      return data || [];
    } catch (error) {
      this.logger.error(
        `Error in findCategoriesByCompany for ${companyId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Get a single chart category by ID
   */
  async findCategoryById(
    companyId: string,
    id: string,
  ): Promise<ChartCategoryResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Category ID are required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_chart_categories')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Chart category ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching chart category ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch chart category: ' + error?.message,
      );
    }
  }

  /**
   * Create a new chart category
   */
  async createCategory(
    companyId: string,
    createChartCategoryDto: CreateChartCategoryDto,
  ): Promise<ChartCategoryResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      if (!createChartCategoryDto.name) {
        throw new BadRequestException('Category name is required');
      }
      if (!createChartCategoryDto.account_type) {
        throw new BadRequestException('Account type is required');
      }

      const { data, error } = await this.supabaseService.client
        .from('chart_categories')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend
            ...createChartCategoryDto,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create chart category for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create chart category: ' + error.message,
        );
      }

      this.logger.log(
        `Chart category created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error creating chart category for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to create chart category: ' + error?.message,
      );
    }
  }

  /**
   * Delete a chart category
   */
  async deleteCategory(
    companyId: string,
    id: string,
  ): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException('Company ID and Category ID are required');
    }

    try {
      // Verify ownership first
      const existing = await this.findCategoryById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Chart category ${id} not found for company ${companyId}`,
        );
      }

      const { error } = await this.supabaseService.client
        .from('chart_categories')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId);

      if (error) {
        this.logger.error(
          `Failed to delete chart category ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete chart category: ' + error.message,
        );
      }

      this.logger.log(
        `Chart category deleted: ${id} for company ${companyId}`,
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
        `Error deleting chart category ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete chart category: ' + error?.message,
      );
    }
  }

  // ============= SUBCATEGORIES =============

  /**
   * Get all chart subcategories for a company
   */
  async findSubcategoriesByCompany(
    companyId: string,
  ): Promise<ChartSubcategoryResponseDto[]> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_chart_subcategories')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) {
        this.logger.error(
          `Failed to fetch chart subcategories for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch chart subcategories: ' + error.message,
        );
      }

      return data || [];
    } catch (error) {
      this.logger.error(
        `Error in findSubcategoriesByCompany for ${companyId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Get all subcategories for a specific category
   */
  async findSubcategoriesByCategory(
    companyId: string,
    categoryId: string,
  ): Promise<ChartSubcategoryResponseDto[]> {
    if (!companyId || !categoryId) {
      throw new BadRequestException(
        'Company ID and Category ID are required',
      );
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_chart_subcategories')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('category_id', categoryId)
        .order('name');

      if (error) {
        this.logger.error(
          `Failed to fetch subcategories for category ${categoryId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to fetch chart subcategories: ' + error.message,
        );
      }

      return data || [];
    } catch (error) {
      this.logger.error(
        `Error fetching subcategories for category ${categoryId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Get a single chart subcategory by ID
   */
  async findSubcategoryById(
    companyId: string,
    id: string,
  ): Promise<ChartSubcategoryResponseDto> {
    if (!companyId || !id) {
      throw new BadRequestException(
        'Company ID and Subcategory ID are required',
      );
    }

    try {
      const { data, error } = await this.supabaseService.client
        .from('vw_mod_finance_chart_subcategories')
        .select('*')
        .eq('id', id)
        .eq('hub_company_id', companyId)
        .single();

      if (error || !data) {
        throw new NotFoundException(
          `Chart subcategory ${id} not found for company ${companyId}`,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Error fetching chart subcategory ${id} for company ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to fetch chart subcategory: ' + error?.message,
      );
    }
  }

  /**
   * Create a new chart subcategory
   */
  async createSubcategory(
    companyId: string,
    createChartSubcategoryDto: CreateChartSubcategoryDto,
  ): Promise<ChartSubcategoryResponseDto> {
    if (!companyId) {
      throw new BadRequestException('Company ID is required');
    }

    try {
      if (!createChartSubcategoryDto.name) {
        throw new BadRequestException('Subcategory name is required');
      }
      if (!createChartSubcategoryDto.category_id) {
        throw new BadRequestException('Category ID is required');
      }

      // Verify the category exists and belongs to the company
      const category = await this.findCategoryById(
        companyId,
        createChartSubcategoryDto.category_id,
      );
      if (!category) {
        throw new BadRequestException(
          `Category ${createChartSubcategoryDto.category_id} not found for company ${companyId}`,
        );
      }

      const { data, error } = await this.supabaseService.client
        .from('chart_subcategories')
        .insert([
          {
            hub_company_id: companyId, // ← FORCED by backend
            ...createChartSubcategoryDto,
          },
        ])
        .select()
        .single();

      if (error) {
        this.logger.error(
          `Failed to create chart subcategory for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to create chart subcategory: ' + error.message,
        );
      }

      this.logger.log(
        `Chart subcategory created: ${data.id} for company ${companyId}`,
      );
      return data;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Error creating chart subcategory for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to create chart subcategory: ' + error?.message,
      );
    }
  }

  /**
   * Delete a chart subcategory
   */
  async deleteSubcategory(
    companyId: string,
    id: string,
  ): Promise<{ success: boolean }> {
    if (!companyId || !id) {
      throw new BadRequestException(
        'Company ID and Subcategory ID are required',
      );
    }

    try {
      // Verify ownership first
      const existing = await this.findSubcategoryById(companyId, id);
      if (!existing) {
        throw new NotFoundException(
          `Chart subcategory ${id} not found for company ${companyId}`,
        );
      }

      const { error } = await this.supabaseService.client
        .from('chart_subcategories')
        .delete()
        .eq('id', id)
        .eq('hub_company_id', companyId);

      if (error) {
        this.logger.error(
          `Failed to delete chart subcategory ${id} for company ${companyId}:`,
          error,
        );
        throw new BadRequestException(
          'Failed to delete chart subcategory: ' + error.message,
        );
      }

      this.logger.log(
        `Chart subcategory deleted: ${id} for company ${companyId}`,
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
        `Error deleting chart subcategory ${id} for ${companyId}:`,
        error,
      );
      throw new BadRequestException(
        'Failed to delete chart subcategory: ' + error?.message,
      );
    }
  }
}
