
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/core/ui/library/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/core/ui/library/dropdown-menu";
import { useCostCenters, useCreateCostCenter, useUpdateCostCenter, useDeleteCostCenter, type CostCenter } from '@/modules/financeiro/financeiro/hooks/useCostCenters';
import { Plus, Building2, MoreHorizontal, Edit, Trash2 } from 'lucide-react';

const costCenterSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  description: z.string().optional(),
});

type CostCenterFormData = z.infer<typeof costCenterSchema>;

export const CostCenterManager = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState<CostCenter | null>(null);
  const { data: costCenters, isLoading } = useCostCenters();
  const createCostCenter = useCreateCostCenter();
  const updateCostCenter = useUpdateCostCenter();
  const deleteCostCenter = useDeleteCostCenter();

  const form = useForm<CostCenterFormData>({
    resolver: zodResolver(costCenterSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const onSubmit = async (data: CostCenterFormData) => {
    try {
      if (editingCenter) {
        await updateCostCenter.mutateAsync({
          id: editingCenter.id,
          name: data.name,
          description: data.description || undefined,
        });
      } else {
        await createCostCenter.mutateAsync({
          name: data.name,
          description: data.description || undefined,
        });
      }
      form.reset();
      setIsDialogOpen(false);
      setEditingCenter(null);
    } catch (error) {
      console.error('Erro ao salvar centro de custo:', error);
    }
  };

  const handleEdit = (center: CostCenter) => {
    setEditingCenter(center);
    form.setValue('name', center.name);
    form.setValue('description', center.description || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este centro de custo?')) {
      await deleteCostCenter.mutateAsync(id);
    }
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingCenter(null);
    form.reset({
      name: '',
      description: '',
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center space-x-2">
          <Building2 className="h-5 w-5" />
          <span>Centros de Custo</span>
        </CardTitle>
        <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Novo Centro de Custo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCenter ? 'Editar Centro de Custo' : 'Novo Centro de Custo'}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome do Centro de Custo</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: Administrativo, Vendas..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Descrição do centro de custo..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createCostCenter.isPending || updateCostCenter.isPending}
                >
                  {createCostCenter.isPending || updateCostCenter.isPending 
                    ? 'Salvando...' 
                    : editingCenter 
                      ? 'Atualizar Centro de Custo'
                      : 'Salvar Centro de Custo'
                  }
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-4">Carregando centros de custo...</div>
        ) : (
          <div className="space-y-2">
            {costCenters?.map(center => (
              <div key={center.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium">{center.name}</div>
                  {center.description && (
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/70 mt-1">{center.description}</div>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleEdit(center)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-red-600"
                      onClick={() => handleDelete(center.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
            {!costCenters?.length && (
              <div className="text-center py-4 text-muted-foreground dark:text-muted-foreground/70">
                Nenhum centro de custo encontrado
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
