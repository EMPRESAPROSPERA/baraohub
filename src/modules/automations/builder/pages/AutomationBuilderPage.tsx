import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Input } from '@/core/ui/library/input';
import { Textarea } from '@/core/ui/library/textarea';
import { Separator } from '@/core/ui/library/separator';
import { cn } from '@/core/ui/utils';
import { getColorValue } from '@/modules/comercial/crm/utils/colorMappings';
import { AutomationEngine, AutomationFlowDefinition, AutomationNode } from '../../../../../packages/lib/automation-engine';
import { BaseIntegrationAdapter, IntegrationManager } from '../../../../../packages/lib/integrations';

const NODE_WIDTH = 220;
const NODE_HEIGHT = 96;

const generateId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 7)}`;

class BuilderPreviewAdapter extends BaseIntegrationAdapter {
  async sendMessage(payload: unknown) {
    return { delivered: true, payload };
  }
}

type BuilderNode = AutomationNode & { position: { x: number; y: number } };
interface BuilderEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}

const palette: Array<Pick<AutomationNode, 'type' | 'label'>> = [
  { type: 'trigger', label: 'Gatilho' },
  { type: 'condition', label: 'Condição' },
  { type: 'action', label: 'Ação' },
];

const defaultNodes: BuilderNode[] = [
  { id: 'trigger-1', type: 'trigger', label: 'Webhook interno', position: { x: 80, y: 120 }, config: { event: 'lead.created' } },
  { id: 'condition-1', type: 'condition', label: 'Lead qualificado?', position: { x: 360, y: 60 }, condition: 'score == 80' },
  {
    id: 'action-1',
    type: 'action',
    label: 'Enviar mensagem',
    position: { x: 360, y: 220 },
    integration: 'automation-preview',
    action: 'sendMessage',
    config: { text: 'Obrigado por se registrar!' },
  },
];

const defaultEdges: BuilderEdge[] = [
  { id: 'edge-1', from: 'trigger-1', to: 'condition-1', label: 'avaliar' },
  { id: 'edge-2', from: 'condition-1', to: 'action-1', label: 'sim' },
];

const nodeColor: Record<string, string> = {
  trigger: 'bg-blue-50 border-blue-200 text-blue-900',
  action: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  condition: 'bg-amber-50 border-amber-200 text-amber-900',
};

function getCenter(position: { x: number; y: number }) {
  return { x: position.x + NODE_WIDTH / 2, y: position.y + NODE_HEIGHT / 2 };
}

const AutomationBuilderPage: React.FC = () => {
  const engine = useMemo(() => new AutomationEngine(), []);
  useEffect(() => {
    try {
      IntegrationManager.getAdapter('automation-preview');
    } catch (error) {
      IntegrationManager.registerAdapter('automation-preview', new BuilderPreviewAdapter({ baseUrl: '' }));
    }
  }, []);
  const [nodes, setNodes] = useState<BuilderNode[]>(defaultNodes);
  const [edges, setEdges] = useState<BuilderEdge[]>(defaultEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('trigger-1');
  const [variablesJson, setVariablesJson] = useState<string>(JSON.stringify({ score: 100, phone: '+55000000' }, null, 2));
  const [connectionStart, setConnectionStart] = useState<string | null>(null);
  const [executionLog, setExecutionLog] = useState<string>('');

  const selectedNode = nodes.find((node) => node.id === selectedNodeId);

  const addNode = (type: AutomationNode['type']) => {
    const newNode: BuilderNode = {
      id: generateId(type),
      type,
      label: `Novo ${type}`,
      position: { x: 120 + nodes.length * 40, y: 140 + nodes.length * 20 },
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const startConnection = (nodeId: string) => {
    if (connectionStart && connectionStart !== nodeId) {
      const edgeId = generateId('edge');
      setEdges((prev) => [...prev, { id: edgeId, from: connectionStart, to: nodeId }]);
      setConnectionStart(null);
      return;
    }
    setConnectionStart(nodeId);
  };

  const updateNodeLabel = (value: string) => {
    setNodes((prev) => prev.map((node) => (node.id === selectedNodeId ? { ...node, label: value } : node)));
  };

  const moveNode = (nodeId: string, dx: number, dy: number) => {
    setNodes((prev) =>
      prev.map((node) =>
        node.id === nodeId
          ? { ...node, position: { x: Math.max(20, node.position.x + dx), y: Math.max(20, node.position.y + dy) } }
          : node,
      ),
    );
  };

  const runPreview = async () => {
    try {
      const parsedVariables = JSON.parse(variablesJson || '{}');
      const flow: AutomationFlowDefinition = {
        id: 'preview-flow',
        name: 'Preview',
        version: 1,
        status: 'draft',
        variables: parsedVariables,
        nodes: nodes.map(({ position, ...node }) => node),
        connections: edges.map((edge) => ({ id: edge.id, from: edge.from, to: edge.to, pathLabel: edge.label })),
      };

      const result = await engine.executeFlow(flow, { variables: parsedVariables });
      const lines = result.steps.map((step) => `• ${step.nodeId}: ${step.status}${step.error ? ` (${step.error})` : ''}`);
      setExecutionLog(lines.join('\n'));
    } catch (error) {
      setExecutionLog(`Erro ao executar preview: ${(error as Error).message}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Builder de Automações</h1>
          <p className="text-muted-foreground">Monte fluxos internos com gatilhos, condições e ações que rodam na engine local.</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline">Canvas interno</Badge>
          <Badge variant="secondary">Versionável</Badge>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <Card className="col-span-3 h-full">
          <CardHeader>
            <CardTitle>Blocos</CardTitle>
            <CardDescription>Arraste ou clique para adicionar no canvas.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {palette.map((item) => (
              <Button key={item.type} variant="outline" className="w-full justify-start" onClick={() => addNode(item.type)}>
                <span className="font-medium capitalize">{item.label}</span>
              </Button>
            ))}
            <Separator className="my-2" />
            <p className="text-xs text-muted-foreground">
              Cada bloco pode ser conectado para construir sequências que serão executadas pela engine interna sem depender de
              webhooks externos.
            </p>
          </CardContent>
        </Card>

        <Card className="col-span-6 h-full">
          <CardHeader>
            <CardTitle>Canvas</CardTitle>
            <CardDescription>Conecte nós e visualize o fluxo.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-[520px] rounded-md border bg-muted/40">
              <svg className="absolute inset-0 pointer-events-none" aria-hidden>
                {edges.map((edge) => {
                  const source = nodes.find((n) => n.id === edge.from);
                  const target = nodes.find((n) => n.id === edge.to);
                  if (!source || !target) return null;
                  const start = getCenter(source.position);
                  const end = getCenter(target.position);
                  return (
                    <g key={edge.id}>
                      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={getColorValue('--color-muted')} strokeWidth={2} markerEnd="url(#arrow)" />
                      {edge.label && (
                        <text x={(start.x + end.x) / 2} y={(start.y + end.y) / 2 - 6} className="fill-slate-500 text-xs">
                          {edge.label}
                        </text>
                      )}
                    </g>
                  );
                })}
                <defs>
                  <marker id="arrow" markerWidth="10" markerHeight="10" refX="10" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill={getColorValue('--color-muted')} />
                  </marker>
                </defs>
              </svg>

              {nodes.map((node) => (
                <div
                  key={node.id}
                  className={cn(
                    'absolute rounded-md border shadow-sm p-3 transition-colors cursor-pointer select-none',
                    nodeColor[node.type],
                    selectedNodeId === node.id && 'ring-2 ring-primary',
                  )}
                  style={{ left: node.position.x, top: node.position.y, width: NODE_WIDTH, height: NODE_HEIGHT }}
                  onClick={() => setSelectedNodeId(node.id)}
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="secondary" className="capitalize">
                      {node.type}
                    </Badge>
                    <Button size="xs" variant={connectionStart === node.id ? 'default' : 'outline'} onClick={() => startConnection(node.id)}>
                      {connectionStart === node.id ? 'Destino?' : 'Conectar'}
                    </Button>
                  </div>
                  <p className="mt-2 font-semibold">{node.label}</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => moveNode(node.id, 0, -20)}>
                      ↑
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => moveNode(node.id, 0, 20)}>
                      ↓
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => moveNode(node.id, -20, 0)}>
                      ←
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => moveNode(node.id, 20, 0)}>
                      →
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3 h-full">
          <CardHeader>
            <CardTitle>Detalhes</CardTitle>
            <CardDescription>Edite o nó selecionado e variáveis do preview.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedNode ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Nó</p>
                  <Badge variant="outline" className="capitalize">
                    {selectedNode.type}
                  </Badge>
                </div>
                <Input value={selectedNode.label} onChange={(e) => updateNodeLabel(e.target.value)} />
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <span>ID</span>
                  <span className="text-right font-mono">{selectedNode.id}</span>
                  <span>Integração</span>
                  <span className="text-right">{selectedNode.integration ?? '-'}</span>
                  <span>Ação</span>
                  <span className="text-right">{selectedNode.action ?? '-'}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Selecione um nó para editar.</p>
            )}

            <Separator className="my-3" />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Variáveis</p>
                <Badge variant="secondary">JSON</Badge>
              </div>
              <Textarea rows={8} value={variablesJson} onChange={(e) => setVariablesJson(e.target.value)} />
            </div>

            <Button className="w-full" onClick={runPreview}>
              Executar preview
            </Button>

            {executionLog && (
              <div className="rounded-md border bg-muted/50 p-3 text-xs font-mono whitespace-pre-wrap">
                {executionLog}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AutomationBuilderPage;
