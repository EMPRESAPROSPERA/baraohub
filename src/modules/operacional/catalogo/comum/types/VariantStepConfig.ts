import { ReactNode } from "react";

/**
 * VariantStepConfig<T> - Blueprint Big Tech para sistemas de variação multi-nicho.
 * 
 * Esta interface permite que qualquer nicho de produto descreva como suas variações
 * devem ser exibidas, selecionadas e precificadas.
 */
export interface VariantStepConfig<TMasterItem> {
  /** Nome amigável da entidade principal (ex: "Essência", "Marca", "Cor") */
  masterEntityLabel: string;
  
  /** Identificador do campo master no objeto de variação (ex: "species_id") */
  masterKey: string;

  /** Nome amigável do agrupador de dimensões (ex: "Bitola", "Tamanho", "Voltagem") */
  dimensionLabel: string;

  /** Unidade padrão para este nicho (ex: "m³", "un", "kg") */
  defaultUnit: string;

  /** Se o estoque deve ser gerenciado individualmente por variação */
  stockPerVariation: boolean;

  /** Se as dimensões (comprimentos, etc) podem ser dinâmicas */
  allowDynamicDimensions: boolean;

  /** 
   * Função para renderizar o card de dimensão 
   * No nicho madeira: Exibe 'Espessura x Largura'
   */
  renderDimensionChip: (item: unknown, unit: string) => ReactNode;

  /** 
   * Função para gerar o payload de variação
   * Permite que cada nicho controle exatamente como a variação é estruturada
   */
  generateVariationPayload: (
    masterItem: TMasterItem, 
    dimensionItem: unknown, 
    basePrices: { cost: number; sale: number }
  ) => unknown;
}
