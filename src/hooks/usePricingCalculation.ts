import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface PricingCalculationInput {
  productId?: string;
  productCode?: string;
  quantity: number;
  sellUnit: string;
  channel?: string;
  targetMargin?: number;
  discount?: number;
}

interface PricingResult {
  price: number;
  directCost: number;
  varCosts: number;
  mcValue: number;
  mcPercent: number;
  markup: number;
  priceFloor: number;
  taxes: number;
  fees: number;
  commission: number;
  // Percentuais em relação ao faturamento
  percentages: {
    directCostPercent: number;
    taxesPercent: number;
    feesPercent: number;
    commissionPercent: number;
    logisticsPercent: number;
    mcPercent: number;
  };
}

export const usePricingCalculation = (companyId: string) => {
  const [calculation, setCalculation] = useState<PricingResult | null>(null);

  // Buscar cost_profiles para o produto
  const { data: costProfiles } = useQuery({
    queryKey: ['cost_profiles', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cost_profiles')
        .select('*')
        .eq('company_id', companyId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const calculatePrice = async (input: PricingCalculationInput): Promise<PricingResult> => {
    // Buscar produto
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('company_id', companyId)
      .or(`id.eq.${input.productId},sku.eq.${input.productCode}`)
      .single();

    if (productError || !product) {
      throw new Error('Produto não encontrado');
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

    // Custo direto = custo de compra + frete + perdas
    const directCost = purchaseCost + freightCost + (purchaseCost * lossPercent);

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

    // Margem de contribuição
    const mcValue = calculatedPrice - directCost - varCosts;
    const mcPercent = (mcValue / calculatedPrice) * 100;

    // Markup
    const markup = calculatedPrice / directCost;

    // Preço mínimo (MC = 18%)
    const minMcPercent = 0.18;
    const priceFloor = (directCost + varCosts) / (1 - minMcPercent);

    const result: PricingResult = {
      price: calculatedPrice * input.quantity,
      directCost: directCost * input.quantity,
      varCosts: varCosts * input.quantity,
      mcValue: mcValue * input.quantity,
      mcPercent,
      markup,
      priceFloor: priceFloor * input.quantity,
      taxes: taxes * input.quantity,
      fees: fees * input.quantity,
      commission: commission * input.quantity,
      percentages: {
        directCostPercent: (directCost / calculatedPrice) * 100,
        taxesPercent: (taxes / calculatedPrice) * 100,
        feesPercent: (fees / calculatedPrice) * 100,
        commissionPercent: (commission / calculatedPrice) * 100,
        logisticsPercent: (logisticsOutCost / calculatedPrice) * 100,
        mcPercent: (mcValue / calculatedPrice) * 100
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