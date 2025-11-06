
import { supabase } from '@/integrations/supabase/client';
import { Negocio } from '../types';

export interface CreateNegocioData {
  title: string;
  description?: string;
  value?: number;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  funnel_id: string;
  company_id?: string;
  assigned_to: string;
  created_by: string;
  estimated_close_date?: string;
  // Novos campos para propostas
  tipo_pessoa?: 'fisica' | 'juridica';
  proposta_data?: any; // Dados específicos da proposta
}

export interface UpdateNegocioData {
  title?: string;
  description?: string;
  value?: number;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  company_id?: string;
  assigned_to?: string;
  estimated_close_date?: string;
  actual_close_date?: string;
  // Novos campos para propostas
  proposta_data?: any;
}

export class NegociosService {
  // ID do funil VENDAS ADM
  private static readonly VENDAS_ADM_FUNNEL_ID = '4086e01a-3316-414e-8cf7-491695e8fa9f';

  /**
   * Busca negócios unificando dados das tabelas negocios e dados_proposta_cliente
   * VERSÃO DEFINITIVA - Busca dados de ambas as tabelas e unifica
   */
  static async findByFunnel(funnelId: string): Promise<Negocio[]> {
    console.log('🔍 NegociosService: Buscando negócios unificados para funil:', funnelId);
    
    if (!funnelId || funnelId.trim() === '' || funnelId === 'all') {
      console.log('⚠️ Funil não selecionado, retornando array vazio');
      return [];
    }

    try {
      // 1. Buscar negócios da tabela negocios (query simples primeiro)
      const { data: negociosData, error: negociosError } = await supabase
        .from('mod_comercial_crm_negocios')
        .select('*')
        .eq('funnel_id', funnelId)
        .order('created_at', { ascending: false });

      if (negociosError) {
        console.error('❌ Erro ao buscar negócios:', negociosError);
        throw negociosError;
      }

      console.log('📊 Negócios encontrados:', negociosData?.length || 0);

      // 2. Buscar propostas da tabela dados_proposta_cliente (apenas para funil VENDAS ADM)
      let propostasData: any[] = [];
      if (funnelId === this.VENDAS_ADM_FUNNEL_ID) {
        console.log('🎯 Buscando propostas para funil VENDAS ADM');
        const { data, error: propostasError } = await supabase
          .from('dados_proposta_cliente')
          .select('*')
          .order('created_at', { ascending: false });

        if (propostasError) {
          console.error('❌ Erro ao buscar propostas:', propostasError);
          throw propostasError;
        }
        
        propostasData = data || [];
        console.log('📊 Propostas encontradas:', propostasData.length);
      }

      // 3. Unificar os dados
      const negociosUnificados: Negocio[] = [];

      // Adicionar negócios tradicionais
      if (negociosData && negociosData.length > 0) {
        for (const negocio of negociosData) {
          // Verificar se existe proposta correspondente
          const propostaCorrespondente = propostasData?.find(p => p.id === negocio.id);
          
          negociosUnificados.push({
            ...negocio,
            user_id: negocio.created_by,
            is_proposta: !!propostaCorrespondente,
            proposta_data: propostaCorrespondente || null,
            companies: null, // Será preenchido depois se necessário
            assigned_user: null // Será preenchido depois se necessário
          } as Negocio);
        }
      }

      // Adicionar propostas que não têm negócio correspondente
      if (propostasData && propostasData.length > 0) {
        for (const proposta of propostasData) {
          const negocioExistente = negociosData?.find(n => n.id === proposta.id);
          
          if (!negocioExistente) {
            // Criar negócio baseado na proposta
            const negocioFromProposta = this.mapPropostaToNegocio(proposta);
            negociosUnificados.push(negocioFromProposta);
          }
        }
      }

      console.log('✅ Total de negócios unificados:', negociosUnificados.length);
      
      return negociosUnificados;

    } catch (error) {
      console.error('❌ Erro ao buscar negócios unificados:', error);
      // Em caso de erro, retornar array vazio para não quebrar a interface
      return [];
    }
  }

  /**
   * Mapeia dados de proposta para formato Negocio
   */
  private static mapPropostaToNegocio(proposta: any): Negocio {
    const isJuridica = proposta.tipo_pessoa === 'juridica';
    
    return {
      id: proposta.id,
      title: isJuridica ? proposta.razao_social : proposta.nome,
      description: `Proposta de ${proposta.tipo_pessoa === 'juridica' ? 'Pessoa Jurídica' : 'Pessoa Física'}`,
      value: isJuridica ? proposta.receita_mensal : proposta.renda_mensal,
      stage: proposta.stage || 'Lead',
      priority: 'medium' as const,
      funnel_id: this.VENDAS_ADM_FUNNEL_ID,
      user_id: proposta.user_id,
      created_by: proposta.user_id,
      assigned_to: proposta.user_id,
      created_at: proposta.created_at,
      updated_at: proposta.updated_at,
      companies: {
        id: proposta.id,
        name: isJuridica ? proposta.razao_social : proposta.nome,
        email: isJuridica ? proposta.email_empresa : proposta.email,
        phone: isJuridica ? proposta.telefone_celular : proposta.cel,
        document: isJuridica ? proposta.cnpj : proposta.cpf,
        type: isJuridica ? 'corporate' : 'individual',
        status: 'prospect',
        tags: []
      },
      assigned_user: null,
      is_proposta: true,
      proposta_data: proposta
    } as Negocio;
  }

  /**
   * Cria negócio unificado
   * Se for funil VENDAS ADM, cria também na tabela dados_proposta_cliente
   */
  static async create(data: CreateNegocioData): Promise<Negocio> {
    console.log('🚀 NegociosService: Criando negócio unificado:', data);
    
    // 1. Criar na tabela negocios (sempre)
    const { data: negocioResult, error: negocioError } = await supabase
      .from('mod_comercial_crm_negocios')
      .insert([{
        title: data.title,
        description: data.description,
        value: data.value,
        stage: data.stage,
        priority: data.priority,
        funnel_id: data.funnel_id,
        company_id: data.company_id,
        assigned_to: data.assigned_to,
        created_by: data.created_by,
        estimated_close_date: data.estimated_close_date
      }])
      .select()
      .single();

    if (negocioError) {
      console.error('❌ Erro ao criar negócio:', negocioError);
      throw negocioError;
    }

    console.log('✅ Negócio criado:', negocioResult);

    // 2. Se for funil VENDAS ADM e tem dados de proposta, criar também na tabela dados_proposta_cliente
    if (data.funnel_id === this.VENDAS_ADM_FUNNEL_ID && data.proposta_data) {
      console.log('🎯 Criando proposta complementar para funil VENDAS ADM');
      
      const propostaData = {
        id: negocioResult.id, // Mesmo ID para relacionamento 1:1
        user_id: data.created_by,
        funnel_id: data.funnel_id,
        stage: data.stage || 'Lead',
        ...data.proposta_data
      };

      const { error: propostaError } = await supabase
        .from('dados_proposta_cliente')
        .insert([propostaData]);

      if (propostaError) {
        console.error('❌ Erro ao criar proposta complementar:', propostaError);
        // Não falhar aqui, apenas logar o erro
      } else {
        console.log('✅ Proposta complementar criada');
      }
    }

    return {
      ...negocioResult,
      user_id: negocioResult.created_by,
      is_proposta: data.funnel_id === this.VENDAS_ADM_FUNNEL_ID,
      proposta_data: data.proposta_data
    } as Negocio;
  }

  /**
   * Atualiza negócio unificado
   * Atualiza ambas as tabelas quando necessário
   */
  static async update(id: string, updates: UpdateNegocioData): Promise<Negocio> {
    console.log('🔄 NegociosService: Atualizando negócio unificado:', id, updates);
    
    // 1. Atualizar tabela negocios
    const { data: negocioResult, error: negocioError } = await supabase
      .from('mod_comercial_crm_negocios')
      .update({
        title: updates.title,
        description: updates.description,
        value: updates.value,
        stage: updates.stage,
        priority: updates.priority,
        company_id: updates.company_id,
        assigned_to: updates.assigned_to,
        estimated_close_date: updates.estimated_close_date,
        actual_close_date: updates.actual_close_date
      })
      .eq('id', id)
      .select()
      .single();

    if (negocioError) {
      console.error('❌ Erro ao atualizar negócio:', negocioError);
      throw negocioError;
    }

    // 2. Se tem dados de proposta, atualizar também dados_proposta_cliente
    if (updates.proposta_data) {
      console.log('🎯 Atualizando proposta complementar');
      
      const { error: propostaError } = await supabase
        .from('dados_proposta_cliente')
        .update({
          stage: updates.stage,
          ultima_saida_consultor: updates.assigned_to,
          ...updates.proposta_data
        })
        .eq('id', id);

      if (propostaError) {
        console.error('❌ Erro ao atualizar proposta:', propostaError);
        // Não falhar aqui, apenas logar o erro
      } else {
        console.log('✅ Proposta complementar atualizada');
      }
    }

    return {
      ...negocioResult,
      user_id: negocioResult.created_by,
      is_proposta: !!updates.proposta_data,
      proposta_data: updates.proposta_data
    } as Negocio;
  }

  /**
   * Deleta negócio unificado
   * Remove de ambas as tabelas quando necessário
   */
  static async delete(id: string): Promise<void> {
    console.log('🗑️ NegociosService: Deletando negócio unificado:', id);
    
    // 1. Verificar se existe proposta complementar
    const { data: proposta } = await supabase
      .from('dados_proposta_cliente')
      .select('id')
      .eq('id', id)
      .maybeSingle();
    
    // 2. Deletar proposta se existir
    if (proposta) {
      console.log('🎯 Deletando proposta complementar:', id);
      const { error: propostaError } = await supabase
        .from('dados_proposta_cliente')
        .delete()
        .eq('id', id);
      
      if (propostaError) {
        console.error('❌ Erro ao deletar proposta:', propostaError);
        throw propostaError;
      }
    }
    
    // 3. Deletar negócio principal
    const { error: negocioError } = await supabase
      .from('mod_comercial_crm_negocios')
      .delete()
      .eq('id', id);

    if (negocioError) {
      console.error('❌ Erro ao deletar negócio:', negocioError);
      throw negocioError;
    }

    console.log('✅ Negócio unificado deletado:', id);
  }

  /**
   * Deleta negócios em lote
   */
  static async bulkDelete(ids: string[]): Promise<void> {
    console.log('🗑️ NegociosService: Deletando negócios unificados em lote:', ids);
    
    // Separar IDs entre propostas e negócios
    const propostaIds: string[] = [];
    const negocioIds: string[] = [];
    
    // Verificar cada ID se é uma proposta
    for (const id of ids) {
      const { data: proposta } = await supabase
        .from('dados_proposta_cliente')
        .select('id')
        .eq('id', id)
        .maybeSingle();
      
      if (proposta) {
        propostaIds.push(id);
      } else {
        negocioIds.push(id);
      }
    }
    
    // Deletar propostas se houver
    if (propostaIds.length > 0) {
      console.log('🎯 Deletando propostas:', propostaIds);
      const { error: propostaError } = await supabase
        .from('dados_proposta_cliente')
        .delete()
        .in('id', propostaIds);
      
      if (propostaError) {
        console.error('❌ Erro ao deletar propostas:', propostaError);
        throw propostaError;
      }
    }
    
    // Deletar negócios se houver
    if (negocioIds.length > 0) {
      console.log('🎯 Deletando negócios:', negocioIds);
      const { error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
        .delete()
        .in('id', negocioIds);
      
      if (negocioError) {
        console.error('❌ Erro ao deletar negócios:', negocioError);
        throw negocioError;
      }
    }

    console.log('✅ Total deletados:', ids.length, '- Propostas:', propostaIds.length, '- Negócios:', negocioIds.length);
  }

  /**
   * Busca negócio por ID com dados unificados
   */
  static async findById(id: string): Promise<Negocio | null> {
    console.log('🔍 NegociosService: Buscando negócio unificado por ID:', id);

    try {
      // 1. Buscar na tabela negocios
      const { data: negocioData, error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
        .select(`
          *,
          companies (
            id,
            name,
            email,
            phone,
            document,
            type,
            status,
            tags
          ),
          assigned_user:profiles!negocios_assigned_to_profiles_fkey (
            id,
            first_name,
            last_name,
            email
          )
        `)
        .eq('id', id)
        .maybeSingle();

      if (negocioError) {
        console.error('❌ Erro ao buscar negócio:', negocioError);
        throw negocioError;
      }

      // 2. Buscar na tabela dados_proposta_cliente
      const { data: propostaData, error: propostaError } = await supabase
        .from('dados_proposta_cliente')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (propostaError) {
        console.error('❌ Erro ao buscar proposta:', propostaError);
        throw propostaError;
      }

      if (negocioData) {
        return {
          ...negocioData,
          user_id: negocioData.created_by,
          is_proposta: !!propostaData,
          proposta_data: propostaData || null
        } as Negocio;
      }

      if (propostaData) {
        return this.mapPropostaToNegocio(propostaData);
      }

      console.log('⚠️ Negócio não encontrado para ID:', id);
      return null;

    } catch (error) {
      console.error('❌ Erro ao buscar negócio unificado:', error);
      throw error;
    }
  }
}


