import { describe, expect, it } from 'vitest';
import {
  BARAO_MADEIRAS_HUB_COMPANY_ID,
  validateMadeirasProductRegistration,
} from './productRegistrationValidation';

const madeirasContext = { hubCompanyId: BARAO_MADEIRAS_HUB_COMPANY_ID };
const moveisContext = { hubCompanyId: 'f7e8d9c0-1234-5678-9abc-def012345678', companyCode: 'MOVEIS' };

describe('productRegistrationValidation', () => {
  it('permite produto comum sem DOF', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'produto_comum',
      name: 'Prego 18x27',
      is_wood: false,
      dof_required: false,
      uom_code: 'un',
      sale_price: 12,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
  });

  it('permite produto comum com preco de venda mascarado em reais', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'produto_comum',
      name: 'Parafuso teste',
      is_wood: false,
      dof_required: false,
      uom_code: 'un',
      sale_price: 'R$ 7,00',
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
  });

  it('bloqueia produto comum com DOF', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'produto_comum',
      is_wood: false,
      dof_required: true,
      uom_code: 'un',
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('COMMON_WITH_DOF');
  });

  it('bloqueia produto comum com m3', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'produto_comum',
      is_wood: false,
      dof_required: false,
      uom_code: 'm3',
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('COMMON_WITH_M3');
  });

  it('bloqueia madeira com DOF sem especie', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'VIGA GARAPEIRA 5 X 11',
      is_wood: true,
      dof_required: true,
      width: 5,
      thickness: 11,
      uom_code: 'm3',
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('WOOD_DOF_MISSING_SPECIES');
  });

  it('permite madeira com DOF sem dimensoes no catalogo', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'VIGA GARAPEIRA 5 X 11',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      uom_code: 'm3',
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('permite madeira com DOF valida como produto base sem estoque inicial', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'VIGA GARAPEIRA 5 X 11',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      width: 5,
      thickness: 11,
      uom_code: 'm3',
      stock_quantity: 0,
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
  });

  it('permite madeira sem DOF com rastreabilidade minima', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_sem_dof',
      name: 'POSTE EUCALIPTO 08 A 10',
      is_wood: true,
      dof_required: false,
      species_id: 'species-1',
      width: 8,
      thickness: 10,
      uom_code: 'm3',
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('bloqueia madeira dimensional sem tipo operacional no nome', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'GARAPEIRA 5 X 11',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      width: 5,
      thickness: 11,
      uom_code: 'm3',
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('WOOD_MISSING_OPERATIONAL_TYPE');
  });

  it('permite tipos operacionais comuns como ripa, ripao, batente e folha de porta', () => {
    const names = [
      'RIPA GARAPEIRA 2 X 5',
      'RIPAO GARAPEIRA 3 X 7',
      'BATENTE GARAPEIRA 3 X 14',
      'FOLHA DE PORTA GARAPEIRA 80 X 210',
    ];

    names.forEach((name) => {
      const result = validateMadeirasProductRegistration({
        status: 'published',
        product_kind: 'madeira_com_dof',
        name,
        is_wood: true,
        dof_required: true,
        species_id: 'species-1',
        width: 5,
        thickness: 11,
        uom_code: 'm3',
        sale_price: 1200,
      }, madeirasContext);

      expect(result.canPublish).toBe(true);
      expect(result.errors.map((e) => e.code)).not.toContain('WOOD_MISSING_OPERATIONAL_TYPE');
    });
  });

  it('nao aceita tipo operacional apenas por trecho dentro de outra palavra', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'GARAPEIRA IMPORTADA 5 X 11',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      width: 5,
      thickness: 11,
      uom_code: 'm3',
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('WOOD_MISSING_OPERATIONAL_TYPE');
  });

  it('bloqueia comprimento direto no produto-mestre de madeira', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'VIGA GARAPEIRA 5 X 11',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      width: 5,
      thickness: 11,
      length: 3,
      uom_code: 'm3',
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('WOOD_MASTER_WITH_LENGTH');
  });

  it('bloqueia madeira sem DOF sem especie', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_sem_dof',
      name: 'POSTE EUCALIPTO 08 A 10',
      is_wood: true,
      dof_required: false,
      width: 8,
      thickness: 10,
      uom_code: 'm3',
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('WOOD_NO_DOF_MISSING_SPECIES');
  });

  it('bloqueia madeira sem DOF marcada como produto comum', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_sem_dof',
      name: 'POSTE EUCALIPTO 08 A 10',
      is_wood: false,
      dof_required: false,
      uom_code: 'm3',
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('WOOD_NO_DOF_NOT_WOOD');
  });

  it('permite deck com unidade m2 e espessura para baixa em m3', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'deck',
      is_wood: true,
      species_id: 'species-1',
      length: 3,
      width: 0.1,
      thickness: 0.02,
      uom_code: 'm2',
      sale_price: 185,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
  });

  it('permite deck sem espessura usando regra padrao de 2cm com aviso', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'deck',
      is_wood: true,
      species_id: 'species-1',
      width: 10,
      uom_code: 'm2',
      sale_price: 185,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
    expect(result.warnings.map((e) => e.code)).toContain('DECK_DEFAULT_THICKNESS_2CM');
  });

  it('bloqueia chapa fracionada', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'chapa_fracionada',
      is_wood: false,
      length: 2.75,
      width: 1.85,
      thickness: 0.018,
      uom_code: 'm2',
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('SHEET_FRACTIONAL_BLOCKED');
  });

  it('permite chapa inteira simples com sinal explicito e dimensoes', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'chapa_inteira',
      is_wood: false,
      length: 2.75,
      width: 1.85,
      thickness: 0.018,
      uom_code: 'chapa',
      sale_price: 250,
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
  });

  it('bloqueia beneficiamento como estoque fisico', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'beneficiamento',
      is_wood: false,
      uom_code: 'un',
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('BENEFIT_AS_STOCK_BLOCKED');
  });

  it('bloqueia madeira dimensional com stock_quantity no publish', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'VIGA GARAPEIRA 5 X 11',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      width: 5,
      thickness: 11,
      uom_code: 'm3',
      stock_quantity: 10,
      sale_price: 1200,
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('DIMENSIONAL_WOOD_STOCK_QUANTITY_BLOCKED');
  });

  it('nao bloqueia Barao dos Moveis com regras da madeireira', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'produto_comum',
      is_wood: false,
      dof_required: true,
      uom_code: 'm3',
    }, moveisContext);

    expect(result.canPublish).toBe(true);
  });

  it('nao trata draft invalido como publish invalido', () => {
    const result = validateMadeirasProductRegistration({
      status: 'draft',
      product_kind: 'deck',
      is_wood: true,
      dof_required: false,
      uom_code: 'm3',
    }, madeirasContext);

    expect(result.canPublish).toBe(true);
  });

  it('bloqueia produto publicado sem preco de venda em Madeiras', () => {
    const result = validateMadeirasProductRegistration({
      status: 'published',
      product_kind: 'madeira_sem_dof',
      name: 'POSTE EUCALIPTO 08 A 10',
      is_wood: true,
      dof_required: false,
      species_id: 'species-1',
      uom_code: 'm3',
      sale_price: 0,
    }, madeirasContext);

    expect(result.canPublish).toBe(false);
    expect(result.errors.map((e) => e.code)).toContain('MISSING_SALE_PRICE');
  });
});
