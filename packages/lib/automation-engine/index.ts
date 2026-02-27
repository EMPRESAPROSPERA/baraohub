import { BaseIntegrationAdapter, IntegrationManager } from '../integrations';

export type AutomationNodeType = 'trigger' | 'action' | 'condition';

export interface AutomationNode {
  id: string;
  type: AutomationNodeType;
  label: string;
  integration?: string;
  action?: string;
  condition?: string;
  config?: Record<string, unknown>;
}

export interface AutomationConnection {
  id: string;
  from: string;
  to: string;
  pathLabel?: string;
  condition?: string;
}

export interface AutomationFlowDefinition {
  id: string;
  name: string;
  version: number;
  status: 'draft' | 'published';
  variables?: Record<string, unknown>;
  nodes: AutomationNode[];
  connections: AutomationConnection[];
}

export interface AutomationExecutionContext {
  variables: Record<string, unknown>;
  onAction?: (payload: { node: AutomationNode; result: unknown }) => void;
}

export interface AutomationExecutionResult {
  flowId: string;
  steps: Array<{ nodeId: string; status: 'success' | 'skipped' | 'failed'; output?: unknown; error?: string }>;
  variables: Record<string, unknown>;
}

export class AutomationEngine {
  private integrationManager: typeof IntegrationManager;
  private webhookHandlers = new Map<string, AutomationFlowDefinition>();

  constructor(manager: typeof IntegrationManager = IntegrationManager) {
    this.integrationManager = manager;
  }

  registerFlowWebhook(event: string, flow: AutomationFlowDefinition) {
    this.webhookHandlers.set(event, flow);
  }

  resolveWebhook(event: string): AutomationFlowDefinition | undefined {
    return this.webhookHandlers.get(event);
  }

  async handleWebhook(event: string, payload: Record<string, unknown>): Promise<AutomationExecutionResult | undefined> {
    const flow = this.webhookHandlers.get(event);
    if (!flow) return undefined;

    return this.executeFlow(flow, { variables: payload });
  }

  async executeFlow(
    flow: AutomationFlowDefinition,
    context: AutomationExecutionContext,
  ): Promise<AutomationExecutionResult> {
    const steps: AutomationExecutionResult['steps'] = [];
    const variables = { ...(flow.variables || {}), ...(context.variables || {}) };
    const visited = new Set<string>();

    const getTargets = (nodeId: string) =>
      flow.connections
        .filter((edge) => edge.from === nodeId)
        .map((edge) => ({ edge, target: flow.nodes.find((n) => n.id === edge.to) }));

    const queue = flow.nodes.filter((node) => node.type === 'trigger');

    while (queue.length) {
      const node = queue.shift();
      if (!node || visited.has(node.id)) continue;
      visited.add(node.id);

      try {
        const output = await this.runNode(node, variables);
        const shouldContinue = node.type !== 'condition' || Boolean(output);

        this.mergeNodeOutput(variables, node, output);

        steps.push({ nodeId: node.id, status: shouldContinue ? 'success' : 'skipped', output });
        if (context.onAction) {
          context.onAction({ node, result: output });
        }

        const targets = getTargets(node.id);
        targets.forEach(({ edge, target }) => {
          if (target && this.shouldTraverseEdge(edge, variables, shouldContinue)) {
            queue.push(target);
          }
        });
      } catch (error) {
        steps.push({ nodeId: node.id, status: 'failed', error: (error as Error).message });
      }
    }

    return { flowId: flow.id, steps, variables };
  }

  private async runNode(node: AutomationNode, variables: Record<string, unknown>) {
    switch (node.type) {
      case 'trigger':
        return { triggered: true, ...node.config };
      case 'condition':
        return this.evaluateCondition(node, variables);
      case 'action':
        return this.runAction(node, variables);
      default:
        throw new Error(`Unsupported node type: ${node.type}`);
    }
  }

  private async runAction(node: AutomationNode, variables: Record<string, unknown>) {
    if (!node.integration || !node.action) {
      return { skipped: true, reason: 'missing-integration' };
    }

    let adapter: BaseIntegrationAdapter;
    try {
      adapter = this.integrationManager.getAdapter(node.integration);
    } catch (err) {
      throw new Error(`Adapter ${node.integration} not registered: ${(err as Error).message}`);
    }

    const actionMethod = (adapter as unknown)[node.action];
    if (typeof actionMethod !== 'function') {
      throw new Error(`Integration adapter ${node.integration} does not expose action ${node.action}`);
    }

    const payload = { ...(node.config || {}), variables };
    return actionMethod.call(adapter, payload);
  }

  private evaluateCondition(node: AutomationNode, variables: Record<string, unknown>) {
    if (!node.condition) return true;

    const normalized = node.condition.trim();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;

    const [leftKey, expected] = normalized.split('==').map((item) => item.trim());
    const currentValue = this.resolveVariable(leftKey, variables);

    if (expected === undefined) {
      return Boolean(currentValue);
    }

    const expectedValue = this.normalizeExpectedValue(expected);
    return this.areValuesEqual(currentValue, expectedValue);
  }

  private shouldTraverseEdge(edge: AutomationConnection, variables: Record<string, unknown>, canContinue: boolean) {
    if (!canContinue) return false;
    if (!edge.condition) return true;

    const [leftKey, expected] = edge.condition.split('==').map((item) => item.trim());
    const currentValue = this.resolveVariable(leftKey, variables);
    const expectedValue = this.normalizeExpectedValue(expected);

    return this.areValuesEqual(currentValue, expectedValue);
  }

  private mergeNodeOutput(
    variables: Record<string, unknown>,
    node: AutomationNode,
    output: unknown,
  ) {
    const previous = variables[node.id];
    variables[node.id] = output;

    if (!output || typeof output !== 'object') return;

    // Guard against non-plain objects (primitives, arrays, null)
    if (Array.isArray(output)) return;

    const previousObject =
      previous && typeof previous === 'object' && !Array.isArray(previous) ? previous : {};

    variables[node.id] = {
      ...previousObject,
      ...output,
    };

    Object.assign(variables, output);
  }

  private resolveVariable(path: string, scope: Record<string, unknown>) {
    if (!path) return undefined;

    return path.split('.').reduce<unknown>((current, key) => {
      if (current == null) return undefined;
      return current[key];
    }, scope);
  }

  private normalizeExpectedValue(value: string) {
    const trimmed = value.trim();
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    if (!Number.isNaN(Number(trimmed)) && trimmed !== '') {
      return Number(trimmed);
    }

    return trimmed.replace(/^['"]|['"]$/g, '');
  }

  private areValuesEqual(left: unknown, right: unknown) {
    if (typeof left === 'boolean' || typeof right === 'boolean') {
      return Boolean(left) === Boolean(right);
    }

    return String(left) === String(right);
  }
}

