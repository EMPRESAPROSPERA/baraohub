import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import type { ImportNegocioData } from '@/types/negocios';

export const useImportNegocios = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  // Validação mínima: só exige que os campos obrigatórios não estejam vazios
  function isValidNegocio(negocio: ImportNegocioData) {
    return (
      negocio.title && // título obrigatório
      negocio.funnel_id && // funnel obrigatório
      negocio.stage // etapa obrigatória
    );
  }

  // Função para normalizar strings (remove acentos, deixa minúsculo, tira espaços extras)
  function normalize(str: string) {
    return str
      ? str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
      : "";
  }

  return useMutation({
    mutationFn: async (negocios: ImportNegocioData[]) => {
      if (!user) throw new Error('Usuário não autenticado');

      const { data: funis, error: funisError } = await supabase.from('mod_comercial_crm_funnels').select('id');
      if (funisError || !funis) throw new Error('Erro ao carregar funis');

      const { data: etapasData, error: etapasError } = await supabase.from('funnel_stages').select('name,funnel_id');
      if (etapasError || !etapasData) throw new Error('Erro ao carregar etapas');

      const funisSet = new Set(funis.map(f => f.id));
      const etapasMap = new Map<string, string[]>();
      etapasData.forEach(e => {
        if (!etapasMap.has(e.funnel_id)) etapasMap.set(e.funnel_id, []);
        etapasMap.get(e.funnel_id)?.push(e.name);
      });

      const results: { lead: ImportNegocioData; status: string; message: string }[] = [];

      // Separar válidos e inválidos
      const validNegocios = negocios.filter(isValidNegocio);
      const invalidNegocios = negocios.filter(n => !isValidNegocio(n));

      // Adicionar aviso para os ignorados
      for (const negocio of invalidNegocios) {
        results.push({
          lead: negocio,
          status: 'error',
          message: 'Campos obrigatórios ausentes (title, funnel_id, stage)'
        });
      }

      for (const negocio of validNegocios) {
        try {
          if (!funisSet.has(negocio.funnel_id)) {
            results.push({ lead: negocio, status: 'error', message: `Funnel ID inválido: ${negocio.funnel_id}` });
            continue;
          }

          // --- NOVA VALIDAÇÃO FLEXÍVEL DE ETAPA ---
          const etapasValidas = etapasMap.get(negocio.funnel_id) || [];
          const etapaNormalizada = normalize(negocio.stage);
          const etapaValida = etapasValidas.find(e => normalize(e) === etapaNormalizada);

          let etapa = etapaValida || etapasValidas[0] || 'lead';

          if (!etapaValida) {
            results.push({
              lead: negocio,
              status: 'warning',
              message: `Etapa inválida (${negocio.stage}), usando fallback: ${etapa}`
            });
          }
          // --- FIM DA NOVA VALIDAÇÃO ---

          // Create company first if company data exists
          let companyId = null;
          if (negocio.company_name) {
            const { data: companyData, error: companyError } = await supabase
              .from('mod_comercial_crm_companies')
              .insert([{
                name: negocio.company_name,
                phone: negocio.company_phone,
                email: negocio.company_email,
                user_id: user.id,
              }])
              .select()
              .single();

            if (companyError) {
              results.push({ lead: negocio, status: 'error', message: `Erro ao criar empresa: ${companyError.message}` });
              continue;
            }
            companyId = companyData.id;
          }

          const { data, error } = await supabase.from('mod_comercial_crm_negocios').insert([{
            title: negocio.title,
            description: negocio.description,
            value: negocio.value || 0,
            stage: etapa,
            priority: negocio.priority || 'medium',
            estimated_close_date: negocio.estimated_close_date,
            funnel_id: negocio.funnel_id,
            company_id: companyId,
            created_by: user.id,
            assigned_to: user.id,
          }]).select().single();

          if (error) {
            results.push({ lead: negocio, status: 'error', message: `Erro: ${error.message}` });
            continue;
          }

          results.push({ lead: negocio, status: 'success', message: 'Importado com sucesso' });

        } catch (err: any) {
          results.push({ lead: negocio, status: 'error', message: `Erro inesperado: ${err.message || err}` });
        }
      }

      return results;
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      const successCount = results.filter(r => r.status === 'success').length;
      const ignoredCount = results.filter(r => r.message.includes('Campos obrigatórios ausentes')).length;
      toast({
        title: 'Importação concluída',
        description: `${successCount} negócios importados com sucesso. ${ignoredCount > 0 ? ignoredCount + ' ignorados por falta de campos obrigatórios.' : ''}`,
      });
    },
    onError: (err: any) => {
      toast({
        title: 'Erro ao importar',
        description: err.message,
        variant: 'destructive',
      });
    }
  });
};