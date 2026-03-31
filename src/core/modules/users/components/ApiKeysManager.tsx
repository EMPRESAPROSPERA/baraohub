// @ts-nocheck
import { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Copy, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useApiKeys, useCreateApiKey, useDeleteApiKey, useToggleApiKey } from '../hooks/useApiKeys';
import { useToast } from "@/core/ui/hooks/useToast";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const ApiKeysManager = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDocDialogOpen, setIsDocDialogOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyDescription, setNewKeyDescription] = useState('');
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

  const { data: apiKeys, isLoading } = useApiKeys();
  const createApiKey = useCreateApiKey();
  const toggleApiKey = useToggleApiKey();
  const deleteApiKey = useDeleteApiKey();
  const { toast } = useToast();

  const handleCreateKey = async () => {
    if (!newKeyName.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Por favor, informe um nome para a chave API.",
        variant: "destructive",
      });
      return;
    }

    await createApiKey.mutateAsync({
      key_name: newKeyName,
      description: newKeyDescription || undefined,
    });

    setNewKeyName('');
    setNewKeyDescription('');
    setIsCreateDialogOpen(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Chave API copiada para a área de transferência.",
    });
  };

  const toggleKeyVisibility = (keyId: string) => {
    const newVisible = new Set(visibleKeys);
    if (newVisible.has(keyId)) {
      newVisible.delete(keyId);
    } else {
      newVisible.add(keyId);
    }
    setVisibleKeys(newVisible);
  };

  const maskApiKey = (key: string) => {
    return key.substring(0, 4) + '••••••••••••' + key.substring(key.length - 4);
  };

  if (isLoading) {
    return <div>Carregando chaves API...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Removido header duplicado - agora está no header da aba */}
      <div className="space-y-4">
        <Dialog open={isDocDialogOpen} onOpenChange={setIsDocDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="hidden">Documentação</Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Documentação da API</DialogTitle>
            </DialogHeader>
            <ApiDocumentation />
          </DialogContent>
        </Dialog>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="hidden">
                <Plus className="h-4 w-4 mr-2" />
                Nova Chave
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Nova Chave API</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="keyName">Nome da Chave *</Label>
                  <Input
                    id="keyName"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder="Ex: Sistema CRM"
                  />
                </div>
                <div>
                  <Label htmlFor="keyDescription">Descrição</Label>
                  <Textarea
                    id="keyDescription"
                    value={newKeyDescription}
                    onChange={(e) => setNewKeyDescription(e.target.value)}
                    placeholder="Descreva o uso desta chave API"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handleCreateKey}
                    disabled={createApiKey.isPending}
                  >
                    {createApiKey.isPending ? 'Criando...' : 'Criar Chave'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

      <div className="grid gap-4">
        {apiKeys?.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">
                Nenhuma chave API criada ainda. Clique em "Nova Chave" para começar.
              </p>
            </CardContent>
          </Card>
        ) : (
          apiKeys?.map((key) => (
            <Card key={key.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{key.key_name}</CardTitle>
                    {key.description && (
                      <CardDescription>{key.description}</CardDescription>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={key.is_active ? "default" : "secondary"}>
                      {key.is_active ? 'Ativa' : 'Inativa'}
                    </Badge>
                    <Switch
                      checked={key.is_active}
                      onCheckedChange={(checked) => 
                        toggleApiKey.mutate({ id: key.id, is_active: checked })
                      }
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <code className="flex-1 bg-muted p-2 rounded text-sm font-mono">
                      {visibleKeys.has(key.id) ? key.api_key : maskApiKey(key.api_key)}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleKeyVisibility(key.id)}
                    >
                      {visibleKeys.has(key.id) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(key.api_key)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteApiKey.mutate(key.id)}
                      disabled={deleteApiKey.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <p>Criada em: {format(new Date(key.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</p>
                    {key.last_used_at && (
                      <p>Último uso: {format(new Date(key.last_used_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

const ApiDocumentation = () => {
  const projectId = "apuamoerskotzllteudx";
  const apiUrl = `https://${projectId}.supabase.co/functions/v1/dados-proposta-cliente`;

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-lg font-semibold mb-3">Endpoint Principal</h3>
        <div className="bg-muted p-4 rounded">
          <p className="font-mono text-sm">POST {apiUrl}</p>
        </div>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Autenticação</h3>
        <p className="mb-2">Inclua sua chave API no header Authorization:</p>
        <pre className="bg-muted p-4 rounded text-sm">
{`Authorization: Bearer SUA_CHAVE_API_AQUI`}
        </pre>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Estrutura JSON - Pessoa Física</h3>
        <pre className="bg-muted p-4 rounded text-sm overflow-x-auto">
{`{
  "tipo_pessoa": "fisica",
  "dados_pessoais": {
    "nome": "João Silva",
    "cpf": "123.456.789-00",
    "rg": "12.345.678-9",
    "data_emissao_rg": "2020-01-15",
    "data_nascimento": "1990-05-20",
    "local_nascimento": "São Paulo, SP",
    "nacionalidade": "Brasileiro",
    "nome_mae": "Maria Silva",
    "profissao": "Engenheiro",
    "renda_mensal": 5000.00,
    "estado_civil": "Solteiro",
    "tel_fixo": "(11) 3333-4444",
    "cel": "(11) 99999-8888",
    "email": "joao@email.com"
  },
  "endereco": {
    "cep": "01234-567",
    "endereco": "Rua das Flores, 123",
    "bairro": "Centro",
    "cidade": "São Paulo"
  },
  "dados_bancarios": {
    "banco": "Banco do Brasil",
    "agencia": "1234-5",
    "conta": "12345-6"
  },
  "dados_sistema": {
    "NOMECONSULTOR": "João Silva"
  }
}`}
        </pre>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Estrutura JSON - Pessoa Jurídica</h3>
        <pre className="bg-muted p-4 rounded text-sm overflow-x-auto">
{`{
  "tipo_pessoa": "juridica",
  "dados_empresa": {
    "razao_social": "Empresa LTDA",
    "cnpj": "12.345.678/0001-90",
    "inscricao_estadual": "123456789",
    "data_constituicao": "2015-03-10",
    "email": "contato@empresa.com",
    "telefone_comercial": "(11) 3333-4444",
    "telefone_celular": "(11) 99999-8888",
    "ramo_atividade": "Tecnologia",
    "receita_mensal": 50000.00
  },
  "endereco_empresa": {
    "cep": "01234-567",
    "endereco": "Av. Paulista, 1000",
    "numero": "1000",
    "complemento": "Sala 101",
    "bairro": "Bela Vista",
    "cidade": "São Paulo"
  },
  "dados_bancarios_empresa": {
    "banco": "Itaú",
    "agencia": "5678-9",
    "conta": "98765-4"
  },
  "socios": [
    {
      "nome": "João Silva",
      "cpf": "123.456.789-00",
      "rg": "12.345.678-9",
      "data_emissao_rg": "2020-01-15",
      "cep": "01234-567",
      "endereco": "Rua das Flores, 123",
      "bairro": "Centro",
      "cidade": "São Paulo",
      "tel_fixo": "(11) 3333-4444",
      "cel": "(11) 99999-8888",
      "email": "joao@email.com",
      "data_nascimento": "1990-05-20",
      "local_nascimento": "São Paulo, SP",
      "nacionalidade": "Brasileiro",
      "nome_mae": "Maria Silva",
      "profissao": "Empresário",
      "renda_mensal": 10000.00,
      "estado_civil": "Casado",
      "nome_conjuge": "Ana Silva",
      "cpf_conjuge": "987.654.321-00"
    }
  ],
  "dados_sistema": {
    "NOMECONSULTOR": "João Silva"
  }
}`}
        </pre>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Dados do Sistema</h3>
        <p className="mb-2">Informações adicionais do sistema que devem ser incluídas em todas as requisições:</p>
        <pre className="bg-muted p-4 rounded text-sm overflow-x-auto">
{`{
  "dados_sistema": {
    "NOMECONSULTOR": "String - Nome do consultor responsável"
  }
}`}
        </pre>
        <p className="text-sm text-muted-foreground mt-2">
          <strong>NOMECONSULTOR:</strong> Campo obrigatório que identifica o consultor responsável pela proposta.
        </p>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Respostas da API</h3>
        <div className="space-y-4">
          <div>
        <h4 className="font-semibold">Sucesso (201)</h4>
            <pre className="bg-muted p-4 rounded text-sm">
{`{
  "success": true,
  "message": "Dados salvos com sucesso",
  "id": "uuid-do-registro",
  "ultima_saida_consultor": "MP{NOME_DO_CONSULTOR}"
}`}
            </pre>
          </div>
          <div>
            <h4 className="font-semibold">Erro de Validação (400)</h4>
            <pre className="bg-muted p-4 rounded text-sm">
{`{
  "error": "Para pessoa física, nome e CPF são obrigatórios"
}`}
            </pre>
          </div>
          <div>
            <h4 className="font-semibold">Erro de Autenticação (401)</h4>
            <pre className="bg-muted p-4 rounded text-sm">
{`{
  "error": "Invalid or inactive API key"
}`}
            </pre>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-lg font-semibold mb-3">Exemplo de Uso (cURL)</h3>
        <pre className="bg-muted p-4 rounded text-sm">
{`curl -X POST ${apiUrl} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer SUA_CHAVE_API" \\
  -d '{
    "tipo_pessoa": "fisica",
    "dados_pessoais": {
      "nome": "João Silva",
      "cpf": "123.456.789-00"
    },
    "endereco": {
      "cep": "01234-567",
      "endereco": "Rua das Flores, 123",
      "bairro": "Centro",
      "cidade": "São Paulo"
    },
    "dados_bancarios": {
      "banco": "Banco do Brasil",
      "agencia": "1234-5",
      "conta": "12345-6"
    },
    "dados_sistema": {
      "NOMECONSULTOR": "João Silva"
    }
  }'`}
        </pre>
      </section>
    </div>
  );
};