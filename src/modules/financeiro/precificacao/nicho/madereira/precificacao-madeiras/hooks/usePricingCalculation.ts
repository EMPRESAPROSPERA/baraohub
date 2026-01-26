import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

interface PricingCalculationInput {
  productId?: string;
  productCode?: string;
  quantity: number;
  sellUnit: string;
  channel?: string;
  targetMargin?: number;
  discount?: number;
  monthlyExpenses?: number;
  expectedMonthlyVolume?: number;
  requestedLength?: number; // Tamanho solicitado para madeiras
  availableLength?: number; // Tamanho disponível em estoque
}

export interface PricingResult {
  price: number;
  directCost: number;
  varCosts: number;
  fixedCostPerUnit: number;
  totalCost: number;
  mcValue: number;
  mcPercent: number;
  netProfit: number;
  netProfitPercent: number;
  markup: number;
  priceFloor: number;
  taxes: number;
  fees: number;
  commission: number;
  scenarios?: {
    aggressive: { price: number; margin: number };
    balanced: { price: number; margin: number };
    premium: { price: number; margin: number };
  };
  // Percentuais em relação ao faturamento
  percentages: {
    directCostPercent: number;
    taxesPercent: number;
    feesPercent: number;
    commissionPercent: number;
    logisticsPercent: number;
    fixedCostPercent: number;
    mcPercent: number;
    netProfitPercent: number;
  };
}

export const usePricingCalculation = (companyId: string) => {
  const [calculation, setCalculation] = useState<PricingResult | null>(null);

  // Buscar cost_profiles para o produto
  const { data: costProfiles } = useQuery({
    queryKey: ['cost_profiles', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_profiles')
        .select('*')
        .eq('hub_company_id', companyId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const calculatePrice = async (input: PricingCalculationInput): Promise<PricingResult> => {
    // Buscar produto
    let query = supabase
      .from(TABLES.CATALOG_ITEMS || 'vw_mod_stock_catalog_items')
      .select('*')
      .eq('hub_company_id', companyId);

    if (input.productId) {
      query = query.eq('id', input.productId);
    } else if (input.productCode) {
      query = query.eq('sku', input.productCode);
    } else {
      throw new Error('É necessário informar o produto');
    }

    const { data: product, error: productError } = await query.maybeSingle();

    if (productError) {
      throw new Error(`Erro ao buscar produto: ${productError.message}`);
    }

    if (!product) {
      throw new Error('Produto não cadastrado. Por favor, cadastre o produto no Estoque primeiro.');
    }

    // Buscar política de custos para este produto/canal
    const costProfile = costProfiles?.find(
      cp => cp.product_id === product.id && 
           (cp.channel === input.channel || !input.channel)
    );

    // Valores base
    const purchaseCost = costProfile?.purchase_cost || product.cost || 0;
    const freightCost = costProfile?.freight_cost || 0;
    const lossPercent = (costProfile?.loss_percent || 0) / 100;

    // Calcular desperdício adicional se usar tamanho maior que o solicitado
    let additionalWaste = 0;
    if (input.requestedLength && input.availableLength && input.availableLength > input.requestedLength) {
      const piecesPerStock = Math.floor(input.availableLength / input.requestedLength);
      const wastePerPiece = input.availableLength - (piecesPerStock * input.requestedLength);
      additionalWaste = (wastePerPiece / input.availableLength);
    }

    // Custo direto = custo de compra + frete + perdas + desperdício de corte
    const totalWaste = lossPercent + additionalWaste;
    const directCost = purchaseCost + freightCost + (purchaseCost * totalWaste);

    // Custos variáveis (taxas, impostos, comissão)
    const taxOutPercent = (costProfile?.tax_out_percent || 0) / 100;
    const cardFeePercent = (costProfile?.card_fee_percent || 0) / 100;
    const marketplaceFeePercent = (costProfile?.marketplace_fee_percent || 0) / 100;
    const commissionPercent = (costProfile?.commission_percent || 0) / 100;
    const logisticsOutCost = costProfile?.logistics_out_cost || 0;

    // Margem alvo (ou usar a padrão de 25%)
    const targetMarginPercent = (input.targetMargin || 25) / 100;

    // Cálculo do preço usando markup
    // Fórmula: Preço = Custo Direto / (1 - (Margem Alvo + Custos Variáveis %))
    const totalVarPercent = taxOutPercent + cardFeePercent + marketplaceFeePercent + commissionPercent;
    const denominator = 1 - (targetMarginPercent + totalVarPercent);
    
    if (denominator <= 0) {
      throw new Error('Margem alvo + custos variáveis excedem 100%');
    }

    let calculatedPrice = (directCost + logisticsOutCost) / denominator;

    // Aplicar desconto se houver
    if (input.discount && input.discount > 0) {
      calculatedPrice = calculatedPrice * (1 - input.discount / 100);
    }

    // Calcular custos variáveis em reais
    const taxes = calculatedPrice * taxOutPercent;
    const fees = calculatedPrice * (cardFeePercent + marketplaceFeePercent);
    const commission = calculatedPrice * commissionPercent;
    const varCosts = taxes + fees + commission + logisticsOutCost;

    // Custo fixo rateado por unidade
    const fixedCostPerUnit = (input.monthlyExpenses && input.expectedMonthlyVolume) 
      ? (input.monthlyExpenses / input.expectedMonthlyVolume)
      : 0;

    // Custo total (direto + variável + fixo rateado)
    const totalCost = directCost + varCosts + fixedCostPerUnit;

    // Margem de contribuição
    const mcValue = calculatedPrice - directCost - varCosts;
    const mcPercent = (mcValue / calculatedPrice) * 100;

    // Lucro líquido (após todos os custos incluindo fixos)
    const netProfit = calculatedPrice - totalCost;
    const netProfitPercent = (netProfit / calculatedPrice) * 100;

    // Markup
    const markup = calculatedPrice / directCost;

    // Preço mínimo (MC = 18%)
    const minMcPercent = 0.18;
    const priceFloor = (directCost + varCosts) / (1 - minMcPercent);

    // Cenários de precificação
    const scenarios = {
      aggressive: {
        price: (totalCost / (1 - 0.18)) * input.quantity, // 18% margem
        margin: 18
      },
      balanced: {
        price: (totalCost / (1 - 0.27)) * input.quantity, // 27% margem
        margin: 27
      },
      premium: {
        price: (totalCost / (1 - 0.37)) * input.quantity, // 37% margem
        margin: 37
      }
    };

    const result: PricingResult = {
      price: calculatedPrice * input.quantity,
      directCost: directCost * input.quantity,
      varCosts: varCosts * input.quantity,
      fixedCostPerUnit: fixedCostPerUnit * input.quantity,
      totalCost: totalCost * input.quantity,
      mcValue: mcValue * input.quantity,
      mcPercent,
      netProfit: netProfit * input.quantity,
      netProfitPercent,
      markup,
      priceFloor: priceFloor * input.quantity,
      taxes: taxes * input.quantity,
      fees: fees * input.quantity,
      commission: commission * input.quantity,
      scenarios,
      percentages: {
        directCostPercent: (directCost / calculatedPrice) * 100,
        taxesPercent: (taxes / calculatedPrice) * 100,
        feesPercent: (fees / calculatedPrice) * 100,
        commissionPercent: (commission / calculatedPrice) * 100,
        logisticsPercent: (logisticsOutCost / calculatedPrice) * 100,
        fixedCostPercent: (fixedCostPerUnit / calculatedPrice) * 100,
        mcPercent: (mcValue / calculatedPrice) * 100,
        netProfitPercent: (netProfit / calculatedPrice) * 100
      }
    };

    setCalculation(result);
    return result;
  };

  return {
    calculation,
    calculatePrice,
    costProfiles
  };
};