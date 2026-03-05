import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Badge } from '@/core/ui/library/badge';
import { Switch } from '@/core/ui/library/switch';
import { toast } from 'sonner';
import { Loader2, Key, Globe, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/core/ui/library/dialog';

type Provider = {
  id: string;
  name: string;
  code: string;
  base_url: string;
  auth_header_format: string;
  api_key: string | null;
  is_active: boolean;
};

export function ProvidersList() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    base_url: '',
    auth_header_format: 'Bearer {key}',
    api_key: '',
    is_active: true,
  });

  const fetchProviders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('ai_providers')
      .select('*')
      .order('name');

    if (error) {
      toast.error('Erro ao carregar provedores.');
      console.error(error);
    } else {
      setProviders(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.code || !formData.base_url) {
      toast.error('Preencha os campos obrigatórios (Nome, Código e URL).');
      return;
    }

    const payload = { ...formData };
    let res;
    if (editingProvider) {
      res = await supabase
        .from('ai_providers')
        .update(payload)
        .eq('id', editingProvider.id);
    } else {
      res = await supabase
        .from('ai_providers')
        .insert([payload]);
    }

    if (res.error) {
      toast.error('Erro ao salvar provedor.');
      console.error(res.error);
    } else {
      toast.success(editingProvider ? 'Provedor atualizado!' : 'Provedor adicionado!');
      setIsDialogOpen(false);
      fetchProviders();
    }
  };

const handleDelete = async (id: string) => {
  if (!confirm('Tem certeza que deseja remover este provedor? Isso pode quebrar funcionalidades que dependem dele.')) return;
  
  const { error } = await supabase
    .from('ai_providers')
    .delete()
    .eq('id', id);
      
    if (error) {
      toast.error('Erro ao remover provedor.');
    } else {
      toast.success('Provedor removido com sucesso.');
      fetchProviders();
    }
  };

  const openNew = () => {
    setEditingProvider(null);
    setFormData({
      name: '',
      code: '',
      base_url: '',
      auth_header_format: 'Bearer {key}',
      api_key: '',
      is_active: true,
    });
    setIsDialogOpen(true);
  };

  const openEdit = (p: Provider) => {
    setEditingProvider(p);
    setFormData({
      name: p.name,
      code: p.code,
      base_url: p.base_url,
      auth_header_format: p.auth_header_format,
      api_key: p.api_key || '',
      is_active: p.is_active,
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center bg-card p-4 rounded-xl border border-border/50 shadow-sm">
        <div>
          <h2 className="text-xl font-semibold">Provedores de Inteligência Artificial</h2>
          <p className="text-sm text-muted-foreground">Adicione ou atualize chaves de API para OpenAI, Anthropic, etc.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg transition-all rounded-xl">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Provedor
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingProvider ? 'Editar Provedor' : 'Novo Provedor'}</DialogTitle>
              <DialogDescription>
                Configure os detalhes da API para garantir a comunicação correta com os modelos.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Nome <span className="text-red-500">*</span></Label>
                <Input id="name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Ex: OpenAI" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="code">Código Interno <span className="text-red-500">*</span></Label>
                <Input id="code" value={formData.code} disabled={!!editingProvider} onChange={e => setFormData({...formData, code: e.target.value})} placeholder="Ex: openai (sem espaços)" />
                <p className="text-xs text-muted-foreground">O código interno é usado nas Edge Functions para formatar o payload.</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="base_url">URL da API <span className="text-red-500">*</span></Label>
                <Input id="base_url" value={formData.base_url} onChange={e => setFormData({...formData, base_url: e.target.value})} placeholder="Ex: https://api.openai.com/v1/chat/completions" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="auth_header">Formato do Header (Auth)</Label>
                <Input id="auth_header" value={formData.auth_header_format} onChange={e => setFormData({...formData, auth_header_format: e.target.value})} placeholder="Ex: Bearer {key}" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="api_key">Chave da API (Secret)</Label>
                <Input id="api_key" type="password" value={formData.api_key} onChange={e => setFormData({...formData, api_key: e.target.value})} placeholder="sk-..." />
              </div>
              <div className="flex items-center space-x-2 mt-2">
                <Switch id="is_active" checked={formData.is_active} onCheckedChange={checked => setFormData({...formData, is_active: checked})} />
                <Label htmlFor="is_active">Provedor Ativo</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} className="bg-violet-600 hover:bg-violet-700 text-white">Salvar Configuração</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : providers.length === 0 ? (
        <div className="text-center p-12 border-2 border-dashed border-border rounded-xl">
          <p className="text-muted-foreground">Nenhum provedor configurado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers.map((p) => (
            <div key={p.id} className="group relative overflow-hidden bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300">
              {/* Status Indicator */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <Badge variant={p.is_active ? "default" : "secondary"} className={p.is_active ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20" : ""}>
                  {p.is_active ? "Ativo" : "Inativo"}
                </Badge>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-xl bg-violet-500/10 flex items-center justify-center">
                  <Globe className="w-6 h-6 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">{p.name}</h3>
                  <code className="text-xs px-2 py-0.5 bg-muted rounded text-muted-foreground font-mono">{p.code}</code>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-2 text-sm">
                  <Globe className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-muted-foreground break-all truncate">{p.base_url}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Key className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {p.api_key ? '••••••••••••••••' : 'Sem chave configurada'}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" onClick={() => openEdit(p)} className="h-8 w-8 text-blue-500 hover:bg-blue-500/10">
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)} className="h-8 w-8 text-red-500 hover:bg-red-500/10">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
