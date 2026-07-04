import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Label } from "@/core/ui/library/label";
import { Skeleton } from "@/core/ui/library/skeleton";

interface PaymentTermsSelectProps {
  value: string; // This is the payment_rule_id (Payment Condition)
  onValueChange: (value: string) => void;
  methodId?: string;
  onMethodChange?: (methodId: string) => void;
  onRuleChange?: (rule: any) => void; // Added to return the whole rule object
  companyId: string | undefined;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const normalizeLabel = (value: unknown) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export const PaymentTermsSelect = ({ value, onValueChange, methodId, onMethodChange, onRuleChange, companyId }: PaymentTermsSelectProps) => {
  const [internalMethodId, setInternalMethodId] = useState<string>("");
  const selectedMethodId = methodId !== undefined ? methodId : internalMethodId;

  // 1. Fetch all active payment methods for this company
  const { data: paymentMethods, isLoading: isLoadingMethods } = useQuery({
    queryKey: ['payment-methods', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        
        .from('vw_mod_finance_payment_methods')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // 2. Fetch all payment rules (Conditions) for this company
  const { data: paymentRules, isLoading: isLoadingRules } = useQuery({
    queryKey: ['payment-rules', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        
        .from('vw_mod_finance_payment_rules')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // 3. Fetch company payment configurations (The Matrix)
  const { data: paymentConfigs, isLoading: isLoadingConfigs } = useQuery({
    queryKey: ['payment-configs', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        
        .from('vw_mod_finance_payment_configurations')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId
  });

  // Derived: Available Methods (those configured for this company)
  const availableMethods = useMemo(() => {
    if (!paymentMethods || !paymentConfigs) return [];
    const validMethodIds = new Set(paymentConfigs.map(c => c.payment_method_id));
    return paymentMethods.filter(m => validMethodIds.has(m.id));
  }, [paymentMethods, paymentConfigs]);

  // Derived: Available Rules for the selected Method
  const availableRules = useMemo(() => {
    if (!paymentRules || !paymentConfigs || !selectedMethodId) return [];
    const validRuleIds = new Set(
      paymentConfigs
        .filter(c => c.payment_method_id === selectedMethodId)
        .map(c => c.payment_rule_id)
    );
    return paymentRules.filter(r => validRuleIds.has(r.id));
  }, [paymentRules, paymentConfigs, selectedMethodId]);

  const resolvedRuleId = useMemo(() => {
    if (!value || !paymentRules) return "";
    if (UUID_RE.test(value)) return value;

    const wanted = normalizeLabel(value);
    const matched = paymentRules.find((rule) => {
      return [rule.display_name, rule.name, rule.description].some((field) => normalizeLabel(field) === wanted);
    });
    return matched?.id || "";
  }, [paymentRules, value]);

  // Sync selectedMethodId if value (Rule ID) changes from outside (e.g. on Edit)
  useEffect(() => {
    if (resolvedRuleId && paymentConfigs && !selectedMethodId) {
      const config = paymentConfigs.find(c => c.payment_rule_id === resolvedRuleId);
      if (config) {
        if (methodId === undefined) {
             setInternalMethodId(config.payment_method_id);
        }
        // If controlled, parent should handle deduction or we assume parent passed correct methodId
        if (onMethodChange && methodId !== config.payment_method_id) {
             onMethodChange(config.payment_method_id);
        }
      }
    }
  }, [resolvedRuleId, paymentConfigs, selectedMethodId, methodId, onMethodChange]);

  useEffect(() => {
    if (!value || !resolvedRuleId || value === resolvedRuleId) return;
    onValueChange(resolvedRuleId);
    const rule = paymentRules?.find(r => r.id === resolvedRuleId);
    if (rule) onRuleChange?.(rule);
  }, [value, resolvedRuleId, paymentRules, onValueChange, onRuleChange]);

  const handleMethodChange = (newMethodId: string) => {
    if (methodId === undefined) {
        setInternalMethodId(newMethodId);
    }

    // Clear the selected rule when the method changes, 
    // unless the current rule is valid for the new method (rare but possible)
    const isValidForNewMethod = paymentConfigs?.some(
      c => c.payment_method_id === newMethodId && c.payment_rule_id === resolvedRuleId
    );
    if (!isValidForNewMethod) {
      onValueChange("");
    }
    onMethodChange?.(newMethodId);
  };

  if (isLoadingMethods || isLoadingRules || isLoadingConfigs) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 1. SELEÇÃO DA FORMA DE PAGAMENTO */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Forma de Pagamento</Label>
        <Select value={selectedMethodId} onValueChange={handleMethodChange}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione a forma" />
          </SelectTrigger>
          <SelectContent>
            {availableMethods.length > 0 ? (
              availableMethods.map((method) => (
                <SelectItem key={method.id} value={method.id}>
                  {method.name}
                </SelectItem>
              ))
            ) : (
              <SelectItem value="none" disabled>Nenhuma forma configurada</SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>

      {/* 2. SELEÇÃO DA CONDICÃO DE PAGAMENTO (FILTRADA) */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Condição de Pagamento</Label>
        <Select 
          value={resolvedRuleId} 
          onValueChange={(v) => {
            onValueChange(v);
            const rule = availableRules.find(r => r.id === v);
            if (rule) onRuleChange?.(rule);
          }}
          disabled={!selectedMethodId}
        >
          <SelectTrigger>
            <SelectValue placeholder={selectedMethodId ? "Selecione a condição" : "Selecione a forma primeiro"} />
          </SelectTrigger>
          <SelectContent>
            {availableRules.map((rule) => (
              <SelectItem key={rule.id} value={rule.id}>
                {rule.display_name || rule.name} {rule.description ? `(${rule.description})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};
