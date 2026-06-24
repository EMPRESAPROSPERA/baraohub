import { describe, expect, it } from 'vitest';
import {
  buildDofDistributionSearchText,
  isEligibleDofDistributionProduct,
} from './dofCatalogEligibility';

describe('dofCatalogEligibility', () => {
  const companyId = 'madeiras-company';
  const speciesId = 'cambara-species';

  it('permite produto madeira ativo com DOF mesmo com estoque zero', () => {
    expect(isEligibleDofDistributionProduct({
      hub_company_id: companyId,
      is_active: true,
      is_wood: true,
      dof_required: true,
      species_id: speciesId,
      name: 'Caibro Cambara 5x10',
    }, { companyId, speciesId })).toBe(true);
  });

  it('permite catalogo legado sem species_id quando o nome contem a essencia selecionada', () => {
    expect(isEligibleDofDistributionProduct({
      hub_company_id: companyId,
      is_active: true,
      is_wood: true,
      dof_required: true,
      species_id: null,
      name: 'Caibro - Cambara Rosa - 5 x 7',
    }, { companyId, speciesId, speciesName: 'Cambará' })).toBe(true);
  });

  it('bloqueia produtos sem DOF ou de outra empresa/especie', () => {
    expect(isEligibleDofDistributionProduct({
      hub_company_id: companyId,
      is_active: true,
      is_wood: true,
      dof_required: false,
      species_id: speciesId,
    }, { companyId, speciesId })).toBe(false);

    expect(isEligibleDofDistributionProduct({
      hub_company_id: 'moveis-company',
      is_active: true,
      is_wood: true,
      dof_required: true,
      species_id: speciesId,
    }, { companyId, speciesId })).toBe(false);

    expect(isEligibleDofDistributionProduct({
      hub_company_id: companyId,
      is_active: true,
      is_wood: true,
      dof_required: true,
      species_id: 'ipe-species',
    }, { companyId, speciesId })).toBe(false);
  });

  it('inclui nome, sku, material e essencia normalizados na busca', () => {
    const searchText = buildDofDistributionSearchText({
      name: 'Caibro 5x10',
      sku: 'MAD-CB-510',
      material: 'Madeira serrada',
      width: 5,
      thickness: 10,
    }, 'Cambará');

    expect(searchText).toContain('caibro');
    expect(searchText).toContain('mad-cb-510');
    expect(searchText).toContain('madeira serrada');
    expect(searchText).toContain('cambara');
    expect(searchText).toContain('10x5');
  });
});
