import { Injectable } from '@nestjs/common';
import {
  CatalogValidationError,
  CatalogValidationResult,
  ValidateCatalogItemInput,
} from './catalog-validation.dto';
import { CatalogValidationRepo } from './catalog-validation.repo';

type EffectiveAllowed = {
  materialIds: string[] | null; // null => livre
  unitIds: string[] | null;     // null => livre
};

@Injectable()
export class CatalogValidationService {
  constructor(private readonly repo: CatalogValidationRepo) {}

  /**
   * Busca allowed efetivo subindo a árvore (herança).
   * - Se encontrar lista não vazia => retorna essa lista
   * - Se nunca encontrar => null (livre)
   */
  private async resolveEffectiveAllowed(hubCompanyId: string, categoryId: string): Promise<EffectiveAllowed> {
    // Proteção contra loop (árvore quebrada)
    const visited = new Set<string>();
    let currentId: string | null = categoryId;

    let effectiveMaterials: string[] | null = null;
    let effectiveUnits: string[] | null = null;

    while (currentId) {
      if (visited.has(currentId)) break;
      visited.add(currentId);

      // Materiais
      if (effectiveMaterials === null) {
        const mats = await this.repo.getAllowedMaterialIds(hubCompanyId, currentId);
        if (mats.length > 0) effectiveMaterials = mats;
      }

      // Unidades
      if (effectiveUnits === null) {
        const units = await this.repo.getAllowedUnits(hubCompanyId, currentId);
        if (units.length > 0) effectiveUnits = units;
      }

      // se ambos resolvidos, pode parar
      if (effectiveMaterials !== null && effectiveUnits !== null) break;

      const parent = await this.repo.getCategoryParent(hubCompanyId, currentId);
      currentId = parent?.id ?? null;
    }

    return { materialIds: effectiveMaterials, unitIds: effectiveUnits };
  }

  /**
   * Valida (server-side) categoria/material/unidade/schema rules.
   * Retorna também allowed efetivo (útil para log/observabilidade e UX).
   */
  async validateCatalogItem(input: ValidateCatalogItemInput): Promise<CatalogValidationResult> {
    const { hubCompanyId, categoryId, baseMaterialId, commercialUomCode, composition } = input;

    // 1) categoria existe no tenant
    try {
      await this.repo.getCategoryOrThrow(hubCompanyId, categoryId);
    } catch {
      throw new CatalogValidationError(
        'CATEGORY_NOT_FOUND',
        'Categoria não encontrada para esta empresa.',
        { hubCompanyId, categoryId },
      );
    }

    // 2) resolve allowed efetivo
    const effective = await this.resolveEffectiveAllowed(hubCompanyId, categoryId);

    // 3) valida material base (se informado)
    if (baseMaterialId) {
      const exists = await this.repo.materialExists(hubCompanyId, baseMaterialId);
      if (!exists) {
        throw new CatalogValidationError(
          'MATERIAL_NOT_ALLOWED',
          'Material inválido (não existe nesta empresa).',
          { hubCompanyId, baseMaterialId },
        );
      }

      if (effective.materialIds !== null && !effective.materialIds.includes(baseMaterialId)) {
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
          { hubCompanyId, commercialUomCode }
        ); 
      } 

      if (effective.unitIds !== null && !effective.unitIds.includes(commercialUomCode)) {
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
        const matOk = await this.repo.materialExists(hubCompanyId, c.materialId);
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
        if (effective.materialIds !== null && !effective.materialIds.includes(c.materialId)) {
          throw new CatalogValidationError(
            'INVALID_COMPOSITION',
            'Composição contém material não permitido para esta categoria.',
            { materialId: c.materialId, categoryId, effectiveAllowedMaterialIds: effective.materialIds },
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
}
