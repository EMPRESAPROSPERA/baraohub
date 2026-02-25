
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useModalState } from '@/core/ui/hooks';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/core/ui/library/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/core/ui/library/dropdown-menu";
import { Badge } from "@/core/ui/library/badge";
import { useCampaigns, useCreateCampaign, useUpdateCampaign, useDeleteCampaign } from '../../hooks/useCampaigns';
import { Plus, TrendingUp, MoreHorizontal, Edit, Trash2, Target } from 'lucide-react';
import { MarketingCampaign } from '../../hooks/useMarketingCampaignsOptimized';

const campaignSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  channel: z.enum(['meta', 'google'], {
    required_error: 'Plataforma é obrigatória',
  }),
  investment: z.number().min(0).default(0),
  lead_goal: z.number().min(0).default(0),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

type CampaignFormData = z.infer<typeof campaignSchema>;

export const CampaignManager = () => {
  const { isOpen, open, close } = useModalState();
  const [editingCampaign, setEditingCampaign] = useState<MarketingCampaign | null>(null);
  const { data: campaigns, isLoading } = useCampaigns();
  const createCampaign = useCreateCampaign();
  const updateCampaign = useUpdateCampaign();
  const deleteCampaign = useDeleteCampaign();

  const form = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      channel: 'meta',
      investment: 0,
      lead_goal: 0,
      start_date: '',
      end_date: '',
    },
  });

  const onSubmit = async (data: CampaignFormData) => {
    try {
      // Ensure required fields are present and properly typed
      const campaignData = {
        name: data.name,
        channel: data.channel,
        investment: data.investment || 0,
        lead_goal: data.lead_goal || 0,
        start_date: data.start_date || undefined,
        end_date: data.end_date || undefined,
      };

      if (editingCampaign) {
        await updateCampaign.mutateAsync({
          ...campaignData,
          id: editingCampaign.id,
        });
      } else {
        await createCampaign.mutateAsync(campaignData);
      }
      form.reset();
      close();
      setEditingCampaign(null);
    } catch (error) {
      console.error('Erro ao salvar campanha:', error);
    }
  };

  const handleEdit = (campaign: MarketingCampaign) => {
    setEditingCampaign(campaign);
    form.setValue('name', campaign.name);
    form.setValue('channel', campaign.channel as 'meta' | 'google');
    form.setValue('investment', campaign.investment || 0);
    form.setValue('lead_goal', campaign.lead_goal || 0);
    form.setValue('start_date', campaign.start_date || '');
    form.setValue('end_date', campaign.end_date || '');
    open();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta campanha?')) {
      await deleteCampaign.mutateAsync(id);
    }
  };

  const handleCloseDialog = () => {
    close();
    setEditingCampaign(null);
    form.reset({
      name: '',
      channel: 'meta',
      investment: 0,
      lead_goal: 0,
      start_date: '',
      end_date: '',
    });
  };

  const getStatusBadge = (syncStatus: string) => {
    const variants = {
      pending: 'secondary',
      syncing: 'outline',
      success: 'default',
      error: 'destructive',
    } as const;

    return <Badge variant={variants[syncStatus as keyof typeof variants] || 'secondary'}>{syncStatus}</Badge>;
  };

  const getPlatformIcon = (channel: string) => {
    return channel === 'meta' ? '📘' : '🔍';
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center space-x-2">
          <TrendingUp className="h-5 w-5" />
          <span>Campanhas de Marketing</span>
        </CardTitle>
        <Dialog open={isOpen} onOpenChange={(newOpen) => newOpen ? open() : handleCloseDialog()}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Nova Campanha
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCampaign ? 'Editar Campanha' : 'Nova Campanha'}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Campanha</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: Promoção Setembro 2024" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="channel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Plataforma</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a plataforma" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="meta">📘 Meta Ads</SelectItem>
                          <SelectItem value="google">🔍 Google Ads</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="investment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Investimento (R$)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0.00" 
                          {...field} 
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lead_goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meta de Leads</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          {...field} 
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="start_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data Início</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="end_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data Fim</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createCampaign.isPending || updateCampaign.isPending}
                >
                  {createCampaign.isPending || updateCampaign.isPending 
                    ? 'Salvando...' 
                    : editingCampaign 
                      ? 'Atualizar Campanha'
                      : 'Criar Campanha'
                  }
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-4">Carregando campanhas...</div>
        ) : (
          <div className="space-y-2">
            {campaigns?.map(campaign => (
              <div key={campaign.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{getPlatformIcon(campaign.channel)}</span>
                    <div>
                      <div className="font-medium">{campaign.name}</div>
                      <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">
                        {campaign.channel === 'meta' ? 'Meta Ads' : 'Google Ads'}
                        {campaign.investment && ` • R$ ${campaign.investment.toFixed(2)}`}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(campaign.sync_status || 'pending')}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEdit(campaign)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => handleDelete(campaign.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
            {!campaigns?.length && (
              <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhuma campanha encontrada</p>
                <p className="text-sm">Crie sua primeira campanha para começar</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
