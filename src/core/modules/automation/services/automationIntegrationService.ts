import { supabase } from '@/integrations/supabase/client';
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';
import { TABLES } from '@/core/utils/supabase-tables';

type Provider = 'n8n' | 'supabase' | 'custom';

export interface AutomationFlow {
  id: string;
  name: string;
  webhookUrl: string;
  provider: Provider;
  metadata?: Record<string, unknown>;
}

export interface AutomationPreview {
  flowId: string;
  payload: Record<string, unknown>;
  headers?: Record<string, string>;
  description?: string;
}

export interface N8nConfigData {
  id?: string;
  n8n_url: string;
  n8n_api_key: string;
  workflow_id?: string | null;
  webhook_url: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface N8nConnectionTestResult {
  success: boolean;
  message?: string;
  error?: string;
  workflows?: number;
}

class AutomationEngine {
  private static instance: AutomationEngine;
  private registeredFlows = new Map<string, AutomationFlow>();

  static getInstance(): AutomationEngine {
    if (!AutomationEngine.instance) {
      AutomationEngine.instance = new AutomationEngine();
    }
    return AutomationEngine.instance;
  }

  registerWebhook(flow: AutomationFlow): void {
    this.registeredFlows.set(flow.id, flow);
    console.log('[AutomationEngine] ✅ Webhook registrado:', {
      id: flow.id,
      name: flow.name,
      provider: flow.provider,
      webhookUrl: flow.webhookUrl?.substring(0, 120),
    });
  }

  getRegisteredFlows(): AutomationFlow[] {
    return Array.from(this.registeredFlows.values());
  }

  getFlowById(flowId: string): AutomationFlow | undefined {
    return this.registeredFlows.get(flowId);
  }

  buildPreview(flowId: string, overrides?: Record<string, unknown>): AutomationPreview {
    const basePayload = {
      event: 'automation.preview',
      generated_at: new Date().toISOString(),
      sample: {
        leadName: 'Lead de Exemplo',
        phone: '+55 11 99999-0000',
        email: 'lead@example.com',
        metadata: {
          source: 'preview',
          campaign: 'preview-campaign',
        },
      },
    };

    return {
      flowId,
      payload: {
        ...basePayload,
        ...(overrides || {}),
      },
      description: 'Payload de preview gerado pelo AutomationEngine',
    };
  }
}

export const automationEngine = AutomationEngine.getInstance();

export class AutomationIntegrationService {
  private static instance: AutomationIntegrationService;
  private bootstrapped = false;
  private cachedConfig: N8nConfigData | null = null;

  private constructor(private engine: AutomationEngine) {}

  static getInstance(): AutomationIntegrationService {
    if (!AutomationIntegrationService.instance) {
      AutomationIntegrationService.instance = new AutomationIntegrationService(automationEngine);
    }
    return AutomationIntegrationService.instance;
  }

  async bootstrap(): Promise<void> {
    if (this.bootstrapped) return;

    await this.registerAutomationWebhooks();

    if (typeof window !== 'undefined') {
      (window as unknown).automationEngine = this.engine;
    }

    this.bootstrapped = true;
  }

  async getActiveN8nConfig(forceRefresh = false): Promise<N8nConfigData | null> {
    if (this.cachedConfig && !forceRefresh) {
      return this.cachedConfig;
    }

    const { data, error } = await supabase
        .from(TABLES.CORE_N8N_INTEGRATIONS)
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.error('[AutomationIntegrationService] ❌ Erro ao buscar config ativa:', error);
      return null;
    }

    this.cachedConfig = data;
    return data;
  }

  async saveN8nConfig(config: {
    url: string;
    apiKey: string;
    webhookUrl: string;
    workflowId?: string;
  }): Promise<N8nConfigData> {
    const existingConfig = await this.getActiveN8nConfig();
    const payload = {
      n8n_url: config.url,
      n8n_api_key: config.apiKey,
      workflow_id: config.workflowId || null,
      webhook_url: config.webhookUrl,
      is_active: true,
      updated_at: new Date().toISOString(),
    };

    let savedConfig: N8nConfigData | null = null;

    if (existingConfig?.id) {
      await supabase
        .from(TABLES.CORE_N8N_INTEGRATIONS)
        .update({ is_active: false })
        .neq('id', existingConfig.id);

      const { data, error } = await supabase
        .from(TABLES.CORE_N8N_INTEGRATIONS)
        .update(payload)
        .eq('id', existingConfig.id)
        .select('*')
        .single();

      if (error) throw error;
      savedConfig = data;
    } else {
      await supabase
        .schema('core')
        .from('vw_core_company_n8n_integrations')
        .update({ is_active: false });

      const { data, error } = await supabase
        .from(TABLES.CORE_N8N_INTEGRATIONS)
        .insert(payload)
        .select('*')
        .single();

      if (error) throw error;
      savedConfig = data;
    }

    this.cachedConfig = savedConfig;
    await this.registerAutomationWebhooks();
    return savedConfig!;
  }

  async testN8nConnection(config: {
    url: string;
    apiKey: string;
    workflowId?: string;
  }): Promise<N8nConnectionTestResult> {
    const { data, error } = await supabase.functions.invoke<N8nConnectionTestResult>('n8n-test-connection', {
      body: {
        url: config.url,
        apiKey: config.apiKey,
        workflowId: config.workflowId || undefined,
      },
    });

    if (error) {
      console.error('[AutomationIntegrationService] ❌ Erro ao testar conexão n8n:', error);
      throw error;
    }

    return data || { success: false, message: 'Resposta inesperada' };
  }

  async loadAutomationFlows(): Promise<AutomationFlow[]> {
    const config = await this.getActiveN8nConfig();
    if (!config || config.is_active === false) return [];

    const webhookUrl = config.webhook_url || (await getN8nWebhookUrl());

    const flow: AutomationFlow = {
      id: config.workflow_id || config.id || 'n8n-global-flow',
      name: 'N8N Global Automation',
      webhookUrl,
      provider: 'n8n',
      metadata: {
        created_at: config.created_at,
        updated_at: config.updated_at,
      },
    };

    return [flow];
  }

  async registerAutomationWebhooks(): Promise<AutomationFlow[]> {
    const flows = await this.loadAutomationFlows();

    flows.forEach(flow => this.engine.registerWebhook(flow));

    return flows;
  }

  buildPreviewPayload(flowId?: string, overrides?: Record<string, unknown>): AutomationPreview {
    const targetFlowId = flowId || this.engine.getRegisteredFlows()[0]?.id || 'automation-preview';
    return this.engine.buildPreview(targetFlowId, overrides);
  }
}
