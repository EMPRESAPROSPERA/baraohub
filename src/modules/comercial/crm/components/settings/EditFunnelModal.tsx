
import React from 'react';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useUpdateFunnel, Funnel } from '../../hooks/useFunnels';
import { useFunnelCompanies } from '../../hooks/useFunnelScope';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Checkbox } from "@/core/ui/library/checkbox";

interface EditFunnelModalProps {
  funnel: Funnel | null;
  isOpen: boolean;
  onClose: () => void;
}

interface FunnelFormData {
  name: string;
  description: string;
  type: 'corporate' | 'partnership' | 'referral';
  color: string;
  scope_type: 'global' | 'per_company';
  selected_companies: string[];
}

const funnelColors = [
  { value: '#A48CF0', name: 'Lavanda' },
  { value: '#91C8F6', name: 'Azul Claro' },
  { value: '#B9FBC0', name: 'Verde Menta' },
  { value: '#FFB3B3', name: 'Rosa Coral' },
  { value: '#FFF2B3', name: 'Amarelo Suave' },
  { value: '#E0B3FF', name: 'Roxo Claro' },
];

export const EditFunnelModal = ({ funnel, isOpen, onClose }: EditFunnelModalProps) => {
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FunnelFormData>();
  const updateFunnel = useUpdateFunnel();

  const selectedColor = watch('color', funnel?.color || '#A48CF0');
  const selectedType = watch('type', (funnel?.type as 'corporate' | 'partnership' | 'referral') || 'corporate');
  const scopeType = watch('scope_type', funnel?.is_global ? 'global' : 'per_company');
  const selectedCompanies = watch('selected_companies', []);

  // Buscar empresas vinculadas ao funil
  const { data: funnelCompanies } = useFunnelCompanies(funnel?.id || '');

  // Buscar empresas
  const { data: companies } = useQuery({
    queryKey: ['companies-for-funnel'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_hub_companies')
        .select('id, trade_name, legal_name, code')
        .eq('status', 'active')
        .order('trade_name');
      if (error) throw error;
      return (data || []).map(c => ({
        id: c.id,
        name: c.trade_name || c.legal_name || 'Sem nome',
        code: c.code
      }));
    }
  });

  const toggleCompany = (companyId: string) => {
    const current = selectedCompanies;
    if (current.includes(companyId)) {
      setValue('selected_companies', current.filter(id => id !== companyId));
    } else {
      setValue('selected_companies', [...current, companyId]);
    }
  };

  React.useEffect(() => {
    if (funnel && funnelCompanies !== undefined) {
      reset({
        name: funnel.name,
        description: funnel.description || '',
        type: (funnel.type as 'corporate' | 'partnership' | 'referral') || 'corporate',
        color: funnel.color || '#A48CF0',
        scope_type: funnel.is_global ? 'global' : 'per_company',
        selected_companies: funnelCompanies || [] // ✅ Carregar empresas vinculadas
      });
    }
  }, [funnel, funnelCompanies, reset]);

  const onSubmit = async (data: FunnelFormData) => {
    if (!funnel) return;

    try {
      const isGlobal = data.scope_type === 'global';

      await updateFunnel.mutateAsync({
        id: funnel.id,
        name: data.name,
        description: data.description,
        type: data.type,
        color: data.color,
        is_global: isGlobal,
        effective_scope: data.scope_type,
        selected_companies: data.selected_companies // ✅ Passar empresas selecionadas
      });
      onClose();
    } catch (error) {
      console.error('Erro ao atualizar funil:', error);
    }
  };

  if (!funnel) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Funil</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="name">Nome do Funil</Label>
            <Input
              id="name"
              {...register('name', { required: 'Nome é obrigatório' })}
              placeholder="Ex: Funil Corporativo"
            />
            {errors.name && (
              <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Descreva o propósito deste funil..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="type">Tipo de Funil</Label>
            <Select value={selectedType} onValueChange={(value) => setValue('type', value as 'corporate' | 'partnership' | 'referral')}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="corporate">Corporativo</SelectItem>
                <SelectItem value="partnership">Parceria</SelectItem>
                <SelectItem value="referral">Indicação</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Cor do Funil</Label>
            <div className="flex gap-3 mt-2">
              {funnelColors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setValue('color', color.value)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    selectedColor === color.value 
                      ? 'border-gray-900 dark:border-white scale-110' 
                      : 'border-gray-300'
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          {/* Escopo do Funil */}
          <div className="border-t pt-4">
            <Label htmlFor="scope_type">Visibilidade do Funil</Label>
            <Select 
              value={scopeType} 
              onValueChange={(value) => setValue('scope_type', value as 'global' | 'per_company')}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o escopo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="global">🌐 Global - Visível para todas empresas</SelectItem>
                <SelectItem value="per_company">🏢 Por Empresa - Selecione empresas específicas</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              {scopeType === 'global' 
                ? 'Este funil estará disponível para todas as empresas do grupo'
                : 'Selecione quais empresas poderão ver e usar este funil'}
            </p>
          </div>

          {/* Seleção de Empresas (quando não for global) */}
          {scopeType === 'per_company' && (
            <div className="border rounded-lg p-4 bg-muted/20">
              <Label className="mb-3 block">Selecione as Empresas</Label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {companies && companies.length > 0 ? (
                  companies.map((company) => (
                    <div key={company.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-${company.id}`}
                        checked={selectedCompanies.includes(company.id)}
                        onCheckedChange={() => toggleCompany(company.id)}
                      />
                      <Label
                        htmlFor={`edit-${company.id}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {company.name}
                      </Label>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhuma empresa encontrada</p>
                )}
              </div>
              {selectedCompanies.length > 0 && (
                <p className="text-xs text-blue-600 mt-2">
                  ✓ {selectedCompanies.length} empresa(s) selecionada(s)
                </p>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              disabled={updateFunnel.isPending || (scopeType === 'per_company' && selectedCompanies.length === 0)}
              className="flex-1 mp-glass-button"
            >
              {updateFunnel.isPending ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
