/**
 * Service para validação e conversão de unidades de medida
 * Includes caching (5 min TTL) para performance
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';

export interface UnitConfig {
  id: string;
  material_type: string;
  default_unit: string;
  allowed_units: string[];
  conversion_factors: Record<string, number>;
  hub_company_id: string;
}

interface CacheEntry {
  config: UnitConfig;
  time: number;
}

@Injectable()
export class UnitsValidationService {
  private configCache = new Map<string, CacheEntry>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor(private prisma: PrismaService) {}

  /**
   * Validar se uma unidade é permitida para um material
   */
  async validateUnit(
    materialType: string,
    unit: string,
    companyId: string,
  ): Promise<{ valid: boolean; config?: UnitConfig; error?: string }> {
    try {
      const config = await this.getConfig(materialType, companyId);

      if (!config) {
        return {
          valid: false,
          error: `Unit configuration not found for material '${materialType}'`,
        };
      }

      const isValid = config.allowed_units.includes(unit);

      if (!isValid) {
        return {
          valid: false,
          error: `Unit '${unit}' not allowed for material '${materialType}'`,
        };
      }

      return {
        valid: true,
        config,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      return {
        valid: false,
        error: `Validation error: ${errorMessage}`,
      };
    }
  }

  /**
   * Converter valor entre unidades
   */
  async convertUnits(
    value: number,
    fromUnit: string,
    toUnit: string,
    materialType: string,
    companyId: string,
  ): Promise<{ success: boolean; value?: number; error?: string }> {
    try {
      const config = await this.getConfig(materialType, companyId);

      if (!config) {
        return {
          success: false,
          error: `Unit configuration not found for material '${materialType}'`,
        };
      }

      // Se conversão é para mesma unidade, retornar direto
      if (fromUnit === toUnit) {
        return { success: true, value };
      }

      // Validar que ambas unidades são permitidas
      if (
        !config.allowed_units.includes(fromUnit) ||
        !config.allowed_units.includes(toUnit)
      ) {
        return {
          success: false,
          error: `One or both units not allowed for material '${materialType}'`,
        };
      }

      // Buscar fator de conversão (ex: m_to_cm)
      const key = `${fromUnit}_to_${toUnit}`;
      const factor = config.conversion_factors[key];

      if (factor === undefined || factor === null) {
        return {
          success: false,
          error: `Conversion from '${fromUnit}' to '${toUnit}' not available`,
        };
      }

      return {
        success: true,
        value: value * factor,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      return {
        success: false,
        error: `Conversion error: ${errorMessage}`,
      };
    }
  }

  /**
   * Obter unidade padrão para um material
   */
  async getDefaultUnit(
    materialType: string,
    companyId: string,
  ): Promise<string | null> {
    try {
      const config = await this.getConfig(materialType, companyId);
      return config?.default_unit || null;
    } catch (error) {
      console.error('Error getting default unit:', error);
      return null;
    }
  }

  /**
   * Obter lista de unidades permitidas para um material
   */
  async getAllowedUnits(
    materialType: string,
    companyId: string,
  ): Promise<string[]> {
    try {
      const config = await this.getConfig(materialType, companyId);
      return config?.allowed_units || [];
    } catch (error) {
      console.error('Error getting allowed units:', error);
      return [];
    }
  }

  /**
   * Obter configuração de unidades (com caching)
   */
  private async getConfig(
    materialType: string,
    companyId: string,
  ): Promise<UnitConfig | null> {
    const cacheKey = `${materialType}:${companyId}`;

    // Verificar cache
    if (this.isCacheValid(cacheKey)) {
      return this.configCache.get(cacheKey)!.config;
    }

    // Query do banco de dados
    const result = await this.prisma.$queryRaw`
      SELECT
        id,
        material_type,
        default_unit,
        allowed_units,
        conversion_factors,
        hub_company_id
      FROM mod_stock.units_configuration
      WHERE material_type = ${materialType}
      AND hub_company_id = ${companyId}
      AND is_active = true
      LIMIT 1
    `;

    if (!result || result.length === 0) {
      return null;
    }

    const config = result[0] as UnitConfig;

    // Armazenar no cache
    this.configCache.set(cacheKey, {
      config,
      time: Date.now(),
    });

    return config;
  }

  /**
   * Verificar se entrada de cache é válida
   */
  private isCacheValid(key: string): boolean {
    const entry = this.configCache.get(key);
    if (!entry) return false;
    return Date.now() - entry.time < this.CACHE_TTL;
  }

  /**
   * Limpar cache (útil para testes)
   */
  clearCache(): void {
    this.configCache.clear();
  }

  /**
   * Limpar entrada específica do cache
   */
  clearCacheEntry(materialType: string, companyId: string): void {
    const cacheKey = `${materialType}:${companyId}`;
    this.configCache.delete(cacheKey);
  }
}
