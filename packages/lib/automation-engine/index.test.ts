import { beforeAll, describe, expect, it } from 'vitest';
import { AutomationEngine, AutomationFlowDefinition } from './index';
import { BaseIntegrationAdapter, IntegrationManager } from '../integrations';

class EchoIntegrationAdapter extends BaseIntegrationAdapter {
  async send(payload: unknown) {
    return { delivered: true, payload };
  }
}

beforeAll(() => {
  try {
    IntegrationManager.getAdapter('echo');
  } catch (error) {
    IntegrationManager.registerAdapter('echo', new EchoIntegrationAdapter({ baseUrl: '' }));
  }
});

describe('AutomationEngine conditional traversal', () => {
  it('evaluates nested variable conditions on nodes', async () => {
    const engine = new AutomationEngine();

    const flow: AutomationFlowDefinition = {
      id: 'flow-nested-condition',
      name: 'Nested condition',
      version: 1,
      status: 'draft',
      variables: {
        payload: { status: 'ok', nested: { flag: true } },
      },
      nodes: [
        { id: 'trigger', type: 'trigger', label: 'start', config: { payload: { status: 'ok', nested: { flag: true } } } },
        { id: 'gate', type: 'condition', label: 'check status', condition: 'payload.status == ok' },
        { id: 'deep', type: 'condition', label: 'check flag', condition: 'payload.nested.flag' },
        { id: 'action', type: 'action', label: 'final', integration: 'echo', action: 'send' },
      ],
      connections: [
        { id: 'edge-1', from: 'trigger', to: 'gate' },
        { id: 'edge-2', from: 'gate', to: 'deep' },
        { id: 'edge-3', from: 'deep', to: 'action' },
      ],
    };

    const result = await engine.executeFlow(flow, { variables: flow.variables });
    const executedNodes = result.steps.map((step) => step.nodeId);

    expect(executedNodes).toEqual(['trigger', 'gate', 'deep', 'action']);
    expect(result.variables.payload.nested.flag).toBe(true);
  });

  it('uses edge conditions with dotted paths to filter targets', async () => {
    const engine = new AutomationEngine();

    const flow: AutomationFlowDefinition = {
      id: 'flow-edge-conditions',
      name: 'Edge conditions',
      version: 1,
      status: 'draft',
      nodes: [
        { id: 'trigger', type: 'trigger', label: 'start', config: { payload: { status: 'ok' } } },
        { id: 'action-accept', type: 'action', label: 'accept', integration: 'echo', action: 'send' },
        { id: 'action-reject', type: 'action', label: 'reject', integration: 'echo', action: 'send' },
      ],
      connections: [
        { id: 'edge-accept', from: 'trigger', to: 'action-accept', condition: 'payload.status == ok' },
        { id: 'edge-reject', from: 'trigger', to: 'action-reject', condition: 'payload.status == failed' },
      ],
    };

    const result = await engine.executeFlow(flow, { variables: {} });
    const executedNodes = result.steps.map((step) => step.nodeId);

    expect(executedNodes).toContain('action-accept');
    expect(executedNodes).not.toContain('action-reject');
  });
});
