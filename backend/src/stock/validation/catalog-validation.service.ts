import { BadRequestException, Injectable } from '@nestjs/common';
import {
  CatalogValidationError,
  CatalogValidationResult,
  MeasurementItemDto,
  ValidateCatalogItemInput,
} from './catalog-validation.dto';
import { CatalogValidationRepo } from './catalog-validation.repo';

type EffectiveAllowed = {
  materialIds: string[] | null; // null => livre
  unitIds: string[] | null; // null => livre
};

@Injectable()
export class CatalogValidationService {
  constructor(private readonly repo: CatalogValidationRepo) {}

  /**
   * Busca allowed efetivo subindo a árvore (herança).
   * - Se encontrar lista não vazia => retorna essa lista
   * - Se nunca encontrar => null (livre)
   */
  private async resolveEffectiveAllowed(
    hubCompanyId: string,
    categoryId: string,
  ): Promise<EffectiveAllowed> {
    // Proteção contra loop (árvore quebrada)
    const visited = new Set<string>();
    const currentId: string | null = categoryId;

    let effectiveMaterials: string[] | null = null;
    let effectiveUnits: string[] | null = null;

    // Constrói a cadeia de IDs para otimizar queries (mas o loop abaixo busca passo a passo se repo não otimizar)
    // O repo otimizado que fiz retorna logo a cadeia. Deixa eu usar a cadeia recursiva do repo!

    // Melhor abordagem com o novo repo:
    const chainIds = await this.repo.getCategoryChainIds(
      hubCompanyId,
      categoryId,
    );

    // Busca em lote
    const [allowedMatsMap, allowedUnitsMap] = await Promise.all([
      this.repo.getAllowedMaterialsByCategoryIds(hubCompanyId, chainIds),
      this.repo.getAllowedUnitsByCategoryIds(hubCompanyId, chainIds),
    ]);

    // Itera do filho pro pai (chainIds está ordenado depth asc, ou seja, filho -> pai -> avô)
    // depth 0 = target category
    for (const catId of chainIds) {
      // Material
      if (effectiveMaterials === null) {
        const mats = allowedMatsMap.get(catId);
        if (mats && mats.length > 0) effectiveMaterials = mats;
      }
      // Unidade
      if (effectiveUnits === null) {
        const units = allowedUnitsMap.get(catId);
        if (units && units.length > 0) effectiveUnits = units;
      }
      // Se ambos resolvidos, break
      if (effectiveMaterials !== null && effectiveUnits !== null) break;
    }

    return { materialIds: effectiveMaterials, unitIds: effectiveUnits };
  }

  /**
   * Valida (server-side) categoria/material/unidade/schema rules.
   * Retorna também allowed efetivo (útil para log/observabilidade e UX).
   */
  async validateCatalogItem(
    input: ValidateCatalogItemInput,
  ): Promise<CatalogValidationResult> {
    const {
      hubCompanyId,
      categoryId,
      baseMaterialId,
      commercialUomCode,
      composition,
    } = input;

    // 1) categoria existe no tenant
    const catExists = await this.repo.categoryExists(hubCompanyId, categoryId);
    if (!catExists) {
      throw new CatalogValidationError(
        'CATEGORY_NOT_FOUND',
        'Categoria não encontrada para esta empresa.',
        { hubCompanyId, categoryId },
      );
    }

    // A) Validação de Medições (novo Multi-Role)
    if (input.measurements && input.measurements.length > 0) {
      await this.validateMeasurements(
        hubCompanyId,
        input.measurements,
        input.status,
        input.is_wood,
      );

      // Cross-check: se enviou campo legado, ele deve bater com o Pricing (source of truth)
      if (input.commercialUomCode) {
        const pricing = input.measurements.find((m) => m.role === 'PRICING');
        if (pricing && pricing.uomCode !== input.commercialUomCode) {
          throw new CatalogValidationError(
            'UNIT_NOT_ALLOWED',
            'Inconsistência: A unidade comercial (legado) difere da unidade de Venda (Pricing).',
            {
              legacyInfo: input.commercialUomCode,
              pricingInfo: pricing.uomCode,
            },
          );
        }
      }
    }

    // 2) resolve allowed efetivo
    const effective = await this.resolveEffectiveAllowed(
      hubCompanyId,
      categoryId,
    );

    // 3) valida material base (se informado)
    if (baseMaterialId) {
      const exists = await this.repo.materialExists(
        hubCompanyId,
        baseMaterialId,
      );
      if (!exists) {
        throw new CatalogValidationError(
          'MATERIAL_NOT_ALLOWED',
          'Material inválido (não existe nesta empresa).',
          { hubCompanyId, baseMaterialId },
        );
      }

      if (
        effective.materialIds !== null &&
        !effective.materialIds.includes(baseMaterialId)
      ) {
        throw new CatalogValidationError(
          'MATERIAL_NOT_ALLOWED',
          'Material não permitido para esta categoria (herdado).',
          {
            hubCompanyId,
            categoryId,
            baseMaterialId,
            effectiveAllowedMaterialIds: effective.materialIds,
          },
        );
      }
    }

    // 4) valida unidade comercial (se informado)
    if (commercialUomCode) {
      // Unidades muitas vezes são globais, mas validamos se 'exists' básico
      const exists = await this.repo.unitExists(commercialUomCode);

      if (!exists) {
        throw new CatalogValidationError(
          'UNIT_NOT_ALLOWED',
          'Unidade inválida (não encontrada).',
          { hubCompanyId, commercialUomCode },
        );
      }

      // Validação de Schema Dimensional (Guarda 2)
      const schemaId = await this.repo.getDimensionSchemaId(
        hubCompanyId,
        categoryId,
      );
      if (schemaId && schemaId !== 'general') {
        // If schema is UUID (not 'general' string), check for restrictions
        // Note: 'general' is string literal in DB sometimes? Or null?
        // Based on frontend logic: value="general" or UUID.
        // Let's assume if it looks like a UUID it's a real schema.
        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            schemaId,
          );

        if (isUuid) {
          const schemaAllowed = await this.repo.getSchemaAllowedUnits(
            hubCompanyId,
            schemaId,
          );
          if (
            schemaAllowed.length > 0 &&
            !schemaAllowed.includes(commercialUomCode)
          ) {
            throw new CatalogValidationError(
              'UNIT_NOT_ALLOWED_BY_SCHEMA',
              'Unidade não permitida pelo Padrão Dimensional da categoria.',
              {
                hubCompanyId,
                categoryId,
                commercialUomCode,
                schemaId,
                allowedUnits: schemaAllowed,
              },
            );
          }
        }
      }

      if (
        effective.unitIds !== null &&
        !effective.unitIds.includes(commercialUomCode)
      ) {
        throw new CatalogValidationError(
          'UNIT_NOT_ALLOWED',
          'Unidade comercial não permitida para esta categoria (herdado).',
          {
            hubCompanyId,
            categoryId,
            commercialUomCode,
            effectiveAllowedUnitIds: effective.unitIds,
          },
        );
      }
    }

    // 5) valida composição
    if (composition?.length) {
      let totalPct = 0;
      let hasPercentage = false;

      for (const c of composition) {
        const matOk = await this.repo.materialExists(
          hubCompanyId,
          c.materialId,
        );
        if (!matOk) {
          throw new CatalogValidationError(
            'INVALID_COMPOSITION',
            'Composição contém material inexistente nesta empresa.',
            { hubCompanyId, materialId: c.materialId },
          );
        }

        if (c.percentage != null) {
          hasPercentage = true;
          if (c.percentage < 0 || c.percentage > 100) {
            throw new CatalogValidationError(
              'INVALID_COMPOSITION',
              'Percentual de composição fora do intervalo 0..100.',
              { materialId: c.materialId, percentage: c.percentage },
            );
          }
          totalPct += c.percentage;
        }

        // Respeitar allowed efetivo se houver
        if (
          effective.materialIds !== null &&
          !effective.materialIds.includes(c.materialId)
        ) {
          throw new CatalogValidationError(
            'INVALID_COMPOSITION',
            'Composição contém material não permitido para esta categoria.',
            {
              materialId: c.materialId,
              categoryId,
              effectiveAllowedMaterialIds: effective.materialIds,
            },
          );
        }
      }

      // Regra condicional: Se usou porcentagem, a soma não pode passar de 100%
      // (Não obrigamos a ser igual a 100%, conforme pedido)
      if (hasPercentage && totalPct > 100.0001) {
        throw new CatalogValidationError(
          'INVALID_COMPOSITION',
          'Soma dos percentuais da composição ultrapassa 100%.',
          { totalPct },
        );
      }
    }

    return {
      ok: true,
      effectiveAllowedMaterialIds: effective.materialIds ?? [],
      effectiveAllowedUnitIds: effective.unitIds ?? [],
    };
  }

  /**
   * Valida array de medições (Pricing/Stock/Logistics)
   */
  private async validateMeasurements(
    hubCompanyId: string,
    measurements: MeasurementItemDto[],
    status?: string,
    isWood?: boolean,
  ) {
    const isDraft = status === 'draft';
    // 1. Cardinalidade de Roles
    const pricing = measurements.filter((m) => m.role === 'PRICING');
    if (!isDraft && pricing.length !== 1) {
      throw new CatalogValidationError(
        'MISSING_PRICING_ROLE',
        'É obrigatório ter exatamente 1 definição de Venda (Pricing).',
      );
    }

    const stock = measurements.filter((m) => m.role === 'STOCK');
    if (stock.length > 1) {
      throw new CatalogValidationError(
        'DUPLICATE_ROLE',
        'Só é permitido 1 definição de Estoque.',
      );
    }

    // Logistics: valida unicidade de métrica
    const logistics = measurements.filter((m) => m.role === 'LOGISTICS');
    const logisticsKeys = new Set<string>();
    for (const l of logistics) {
      const key = `${l.role}-${l.metric}`;
      if (logisticsKeys.has(key)) {
        throw new CatalogValidationError(
          'DUPLICATE_ROLE',
          `Métrica duplicada para Logística: ${l.metric}`,
        );
      }
      logisticsKeys.add(key);
    }

    // 2. Validação Individual
    for (const m of measurements) {
      if (!m.uomCode || m.uomCode.trim() === '') {
        throw new CatalogValidationError(
          'UNIT_NOT_ALLOWED',
          `A unidade de medida é obrigatória para a métrica de ${m.role}.`,
        );
      }

      // Schema Checks (Apenas se possuir schemaId válido e não general)
      if (m.schemaId && m.schemaId !== 'general') {
        const schemaDetails = await this.repo.getDimensionSchemaDetails(
          hubCompanyId,
          m.schemaId,
        );

        if (!schemaDetails) {
          throw new CatalogValidationError(
            'SCHEMA_NOT_FOUND',
            `Schema dimensional não encontrado ou inválido: ${m.schemaId}`,
          );
        }

        if (schemaDetails.is_active === false) {
          throw new CatalogValidationError(
            'SCHEMA_NOT_FOUND',
            `Schema dimensional inativo: ${schemaDetails.name}`,
          );
        }

        // Allowed Units Check
        const allowed = await this.repo.getSchemaAllowedUnits(
          hubCompanyId,
          m.schemaId,
        );
        if (allowed.length > 0 && !allowed.includes(m.uomCode)) {
          throw new CatalogValidationError(
            'UNIT_NOT_ALLOWED_BY_SCHEMA',
            `Unidade ${m.uomCode} não permitida pelo schema ${schemaDetails.name}`,
            { allowedUnits: allowed },
          );
        }

        // Validação de Dimensões (Guarda 2)
        const axisCount = schemaDetails.order_sequence.length;

        const checkDim = (val: number | null | undefined, axisName: string) => {
          // AC-FIX (6.3): Se for madeira, as dimensões base são irrelevantes (variações mandam)
          if (!isDraft && !isWood && (val === null || val === undefined)) {
            throw new CatalogValidationError(
              'INVALID_DIMENSIONS',
              `Dimensão ${axisName} é obrigatória para schema ${schemaDetails.name}`,
            );
          }
        };

        if (axisCount >= 1) checkDim(m.dim1, '1');
        if (axisCount >= 2) checkDim(m.dim2, '2');
        if (axisCount >= 3) checkDim(m.dim3, '3');

        // Validação de dimensoes proibidas?
        if (axisCount < 2 && m.dim2 != null) {
          throw new CatalogValidationError(
            'INVALID_DIMENSIONS',
            `Dimensão 2 não deve ser preenchida para schema ${schemaDetails.name}`,
          );
        }
        if (axisCount < 3 && m.dim3 != null) {
          throw new CatalogValidationError(
            'INVALID_DIMENSIONS',
            `Dimensão 3 não deve ser preenchida para schema ${schemaDetails.name}`,
          );
        }
      }
    }
  }

  /**
   * Valida propriedades do DTO contra lista de propriedades válidas
   * Retorna array com propriedades inválidas encontradas
   */
  private validateSchemaProperties(item: unknown): string[] {
    const invalidProperties: string[] = [];
    const validProperties = [
      'category_id',
      'name',
      'description',
      'sku',
      'sale_price',
      'cost_price',
      'min_stock',
      'is_active',
      'status',
      'category_name',
      'base_material_id',
      'commercial_uom_code',
      'composition',
      'hub_company_id',
      'measurements',
      'baseMaterialId',
      'commercialUomCode',
    ];

    for (const key of Object.keys(item as object)) {
      if (!validProperties.includes(key)) {
        invalidProperties.push(key);
      }
    }

    return invalidProperties;
  }

  /**
   * Valida DTO antes de salvar - rejeita propriedades inválidas
   * Lança BadRequestException se houver propriedades inválidas
   */
  async validateBeforeSave(item: unknown): Promise<void> {
    const invalidProps = this.validateSchemaProperties(item);

    if (invalidProps.length > 0) {
      throw new BadRequestException(
        `Invalid properties: ${invalidProps.join(', ')}`,
      );
    }
  }
}
