import { createClient } from '@supabase/supabase-js';

// Setup Supabase Client (Ensure you have env vars or use a singleton)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

interface LogicNode {
  id: string;
  type: string;
  properties?: Record<string, unknown>;
}

interface LogicEdge {
  sourceNodeId: string;
  targetNodeId: string;
}

interface LogicGraph {
  nodes: LogicNode[];
  edges: LogicEdge[];
}

export class WorkflowTranslatorService {
  
  /**
   * Main entry point: Executes a workflow by ID
   */
  static async executeWorkflow(workflowId: string, contextData: unknown = {}) {
    console.log(`[Translator] Starting execution for Workflow ID: ${workflowId}`);

    // 1. Fetch Workflow Definition
    const { data: workflow, error } = await supabase
      .schema('core')
      .from('automation_workflows')
      .select('logic_json, n8n_webhook_url')
      .eq('id', workflowId)
      .single();

    if (error || !workflow) {
      console.error('[Translator] Workflow not found', error);
      throw new Error('Workflow not found');
    }

    const logicGraph = workflow.logic_json as LogicGraph;

    // 2. Translate Nodes to n8n Steps
    const n8nPayload = this.translateGraphToN8nPayload(logicGraph, contextData);

    // 3. Send to n8n (Mock or Real)
    // If specific webhook URL is stored, use it. Otherwise use a default master webhook.
    const targetUrl = workflow.n8n_webhook_url || 'https://n8n.seu-servidor.com/webhook/master-executor';
    
    console.log(`[Translator] Sending payload to n8n: ${targetUrl}`, n8nPayload);

    try {
        // In a real scenario, use fetch/axios here
        const response = await fetch(targetUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(n8nPayload)
        });
        
        const result = await response.json();
        return result;
    } catch (err) {
        console.warn('[Translator] n8n execution failed (likely due to mock URL). details:', err);
        return { success: false, error: 'n8n connection failed' };
    }
  }

  /**
   * Tranforms LogicFlow nodes into an n8n-digestible format
   */
  private static translateGraphToN8nPayload(graph: LogicGraph, context: unknown) {
    const steps = graph.nodes.map(node => {
      let actionType = 'UNKNOWN';
      let parameters = {};

      switch (node.type) {
        case 'estoque':
          actionType = 'CHECK_INVENTORY';
          parameters = { 
              dbTable: 'products', 
              ...node.properties 
          };
          break;
        case 'financeiro':
          actionType = 'PROCESS_PAYMENT';
          parameters = { 
              provider: 'stripe', 
              ...node.properties 
          };
          break;
        case 'notificacao':
             actionType = 'SEND_NOTIFICATION';
             parameters = {
                 channel: node.properties?.channel || 'email',
                 ...node.properties
             };
             break;
        default:
          actionType = 'GENERIC_STEP';
          parameters = node.properties || {};
      }

      return {
        stepId: node.id,
        action: actionType,
        params: parameters
      };
    });

    // Simple sequential mapping for now (ignoring complex branching for MVP)
    // Ideally, we would map edges to determine execution order.
    
    return {
      workflowId: 'dynamic-execution',
      timestamp: new Date().toISOString(),
      initialContext: context,
      executionPlan: steps
    };
  }
}
