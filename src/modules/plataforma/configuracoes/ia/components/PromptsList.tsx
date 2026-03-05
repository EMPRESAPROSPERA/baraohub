import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Badge } from '@/core/ui/library/badge';
import { Switch } from '@/core/ui/library/switch';
import { toast } from 'sonner';
import { Loader2, MessageSquare, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/core/ui/library/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';

type PromptConfig = {
  id: string;
  feature_code: string;
  provider_id: string;
  model_name: string;
  temperature: number;
  system_prompt: string;
  user_prompt_template: string;
  is_active: boolean;
};

type Provider = {
  id: string;
  name: string;
  code: string;
};

type AIFeature = {
  feature_code: string;
  module_name: string;
  name: string;
  description: string;
};

export function PromptsList() {
  const [prompts, setPrompts] = useState<(PromptConfig & { provider?: Provider | null })[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [features, setFeatures] = useState<AIFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptConfig | null>(null);

  const [formData, setFormData] = useState<PromptConfig>({
    id: '',
    feature_code: '',
    provider_id: '',
    model_name: 'gpt-4o-mini',
    temperature: 0.7,
    system_prompt: '',
    user_prompt_template: '',
    is_active: true,
  });

  const fetchData = async () => {
    setLoading(true);
    // Busca Provedores
    const { data: provs } = await supabase.from('ai_providers').select('id, name, code').order('name');
    if (provs) setProviders(provs);

    // Busca Catálogo de Features
    const { data: feats } = await supabase.from('vw_ai_features').select('*').order('module_name');
    if (feats) setFeatures(feats as any);

    // Busca Prompts
    const { data: prompts, error } = await supabase
      .from('ai_prompts')
      .select('*, provider:provider_id(id, name, code)')
      .order('feature_code');

    if (error) {
      toast.error('Erro ao carregar prompts.');
      console.error(error);
    } else {
      setPrompts(prompts as any);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async () => {
    if (!formData.feature_code || !formData.provider_id || !formData.model_name || !formData.system_prompt) {
      toast.error('Preencha os campos obrigatórios.');
      return;
    }

    const payload = {
      feature_code: formData.feature_code,
      provider_id: formData.provider_id,
      model_name: formData.model_name,
      temperature: formData.temperature,
      system_prompt: formData.system_prompt,
      user_prompt_template: formData.user_prompt_template,
      is_active: formData.is_active,
    };

    let res;
    if (editingPrompt) {
      res = await supabase
        .from('ai_prompts')
        .update(payload)
        .eq('id', editingPrompt.id);
    } else {
      res = await supabase
        .from('ai_prompts')
        .insert([payload]);
    }

    if (res.error) {
      toast.error('Erro ao salvar configuração do comando.');
      console.error(res.error);
    } else {
      toast.success(editingPrompt ? 'Comando atualizado!' : 'Comando adicionado!');
      setIsDialogOpen(false);
      fetchData();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente remover esta configuração? O recurso que depende dela deixará de funcionar.')) return;
    const { error } = await supabase.from('ai_prompts').delete().eq('id', id);
    if (!error) {
      toast.success('Comando removido com sucesso.');
      fetchData();
    } else {
      toast.error('Erro ao remover comando.');
    }
  };

  const openNew = () => {
    setEditingPrompt(null);
    setFormData({
      id: '',
      feature_code: '',
      provider_id: providers.length > 0 ? providers[0].id : '',
      model_name: 'gpt-4o-mini',
      temperature: 0.7,
      system_prompt: 'Você é um assistente útil e objetivo.',
      user_prompt_template: 'Responda a esta solicitação: {{content}}',
      is_active: true,
    });
    setIsDialogOpen(true);
  };

  const openEdit = (p: PromptConfig) => {
    setEditingPrompt(p);
    setFormData({ ...p });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center bg-card p-4 rounded-xl border border-border/50 shadow-sm">
        <div>
          <h2 className="text-xl font-semibold">Configuração de Comandos (Prompts)</h2>
          <p className="text-sm text-muted-foreground">Vincule provedores e defina o comportamento de IA das funcionalidades.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg transition-all rounded-xl">
              <Plus className="w-4 h-4 mr-2" />
              Novo Comando
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPrompt ? 'Editar Comando' : 'Novo Comando'}</DialogTitle>
              <DialogDescription>
                Defina instruções para o agente de IA dessa funcionalidade específica.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Catálogo de Features <span className="text-red-500">*</span></Label>
                  <Select 
                    disabled={!!editingPrompt} 
                    value={formData.feature_code} 
                    onValueChange={v => setFormData({...formData, feature_code: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a ferramenta do sistema" />
                    </SelectTrigger>
                    <SelectContent>
                      {features.map(f => (
                        <SelectItem key={f.feature_code} value={f.feature_code}>
                          {f.module_name} - {f.name}
                        </SelectItem>
                      ))}
                      {features.length === 0 && (
                        <SelectItem value="marketing-strategy" disabled>Carregando catálogo...</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1 text-balance">
                    {features.find(f => f.feature_code === formData.feature_code)?.description || ''}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Provedor (API) <span className="text-red-500">*</span></Label>
                  <Select value={formData.provider_id} onValueChange={v => setFormData({...formData, provider_id: v})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um provedor" />
                    </SelectTrigger>
                    <SelectContent>
                      {providers.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Modelo IA <span className="text-red-500">*</span></Label>
                  <Input 
                    value={formData.model_name} 
                    onChange={e => setFormData({...formData, model_name: e.target.value})} 
                    placeholder="Ex: gpt-4o, claude-3" 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Temperatura (0 a 1) <span className="text-red-500">*</span></Label>
                  <Input 
                    type="number" 
                    step="0.1" 
                    min="0" 
                    max="2"
                    value={formData.temperature} 
                    onChange={e => setFormData({...formData, temperature: parseFloat(e.target.value)})} 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Comando do Sistema (System Prompt) <span className="text-red-500">*</span></Label>
                <Textarea 
                  className="h-28 font-mono text-sm" 
                  value={formData.system_prompt} 
                  onChange={e => setFormData({...formData, system_prompt: e.target.value})} 
                  placeholder="Instruções primárias para o agente (comportamento, regras)..." 
                />
              </div>

              <div className="space-y-2">
                <Label>Template do Usuário (User Prompt) <span className="text-red-500">*</span></Label>
                <Textarea 
                  className="h-36 font-mono text-sm" 
                  value={formData.user_prompt_template} 
                  onChange={e => setFormData({...formData, user_prompt_template: e.target.value})} 
                  placeholder="Template usando {{variaveis}}. Ex: Escreva um e-mail sobre {{topic}} com tom {{tone}}." 
                />
              </div>

              <div className="flex items-center space-x-2 border-t pt-4">
                <Switch 
                  id="prompt_is_active" 
                  checked={formData.is_active} 
                  onCheckedChange={checked => setFormData({...formData, is_active: checked})} 
                />
                <Label htmlFor="prompt_is_active">Comando Ativo (Disponível na plataforma)</Label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} className="bg-violet-600 hover:bg-violet-700 text-white">Salvar Comando</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
        </div>
      ) : prompts.length === 0 ? (
        <div className="text-center p-12 border-2 border-dashed border-border rounded-xl">
          <p className="text-muted-foreground">Nenhum comando configurado.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {(() => {
            // Grouping logic: Group by main Category (Part before /)
            const grouped = prompts.reduce((acc, p) => {
              const feature = features.find(f => f.feature_code === p.feature_code);
              const fullName = feature?.module_name || 'Geral';
              if (!acc[fullName]) acc[fullName] = [];
              acc[fullName].push(p);
              return acc;
            }, {} as Record<string, typeof prompts>);

            // Re-grouping smaller single-prompt modules into their main category
            const finalGroups: Record<string, typeof prompts> = {};
            Object.entries(grouped).forEach(([name, items]) => {
              const category = name.split(' / ')[0];
              // If Marketing or has many items, keep specific. Otherwise, group in category.
              if (items.length > 2 || name.includes('Marketing')) {
                finalGroups[name] = items;
              } else {
                const catName = category + ' (Geral)';
                if (!finalGroups[catName]) finalGroups[catName] = [];
                finalGroups[catName].push(...items);
              }
            });

            return Object.entries(finalGroups).sort().map(([groupName, groupItems]) => (
              <div key={groupName} className="space-y-4">
                <div className="flex items-center gap-2 px-2">
                  <div className="h-3 w-1 bg-violet-500 rounded-full" />
                  <h3 className="text-sm font-bold text-foreground/60 uppercase tracking-widest">{groupName}</h3>
                  <Badge variant="outline" className="text-[10px] h-4 bg-muted/20 border-border/40 font-normal">
                    {groupItems.length}
                  </Badge>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {groupItems.map((p) => (
                    <div key={p.id} className="group flex flex-col bg-card/60 border border-border/40 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-border/80 transition-all duration-200">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div className="shrink-0 h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                            <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          </div>
                          <div className="overflow-hidden">
                            <h3 className="text-sm font-semibold truncate" title={features.find(f => f.feature_code === p.feature_code)?.name || p.feature_code}>
                              {features.find(f => f.feature_code === p.feature_code)?.name || p.feature_code}
                            </h3>
                            <div className="flex gap-1 mt-0.5">
                              <span className="text-[10px] text-muted-foreground/70">{p.model_name}</span>
                            </div>
                          </div>
                        </div>
                        <Badge variant={p.is_active ? "default" : "secondary"} className={`text-[10px] h-4 px-1.5 ${p.is_active ? "bg-emerald-500/10 text-emerald-500 border-none" : ""}`}>
                          {p.is_active ? "Ativo" : "Off"}
                        </Badge>
                      </div>

                      <div className="flex-1 bg-muted/20 p-2 rounded-lg border border-border/10 mb-3 overflow-hidden">
                        <p className="text-[10px] text-muted-foreground/50 font-semibold mb-0.5 uppercase">System</p>
                        <p className="text-[11px] font-mono line-clamp-3 text-muted-foreground leading-relaxed">
                          {p.system_prompt}
                        </p>
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t border-border/20">
                        <span className="text-[10px] text-muted-foreground/40 font-mono">
                          T: {p.temperature}
                        </span>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(p)} className="h-7 w-7 text-blue-500 hover:bg-blue-500/10 hover:text-blue-600">
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)} className="h-7 w-7 text-red-500 hover:bg-red-500/10 hover:text-red-600">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ));
          })()}
        </div>
      )}
    </div>
  );
}
