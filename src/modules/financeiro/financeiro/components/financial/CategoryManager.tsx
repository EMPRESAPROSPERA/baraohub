
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/core/ui/library/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { useFinancialCategories, useCreateFinancialCategory } from '@/modules/financeiro/financeiro/hooks/useFinancialCategories';
import { Plus, Tag } from 'lucide-react';

const categorySchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  type: z.enum(['receita', 'despesa']),
});

type CategoryFormData = z.infer<typeof categorySchema>;

export const CategoryManager = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: categories, isLoading } = useFinancialCategories();
  const createCategory = useCreateFinancialCategory();

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      type: 'despesa',
    },
  });

  const onSubmit = async (data: CategoryFormData) => {
    try {
      await createCategory.mutateAsync({
        name: data.name,
        type: data.type,
        is_default: false,
      });
      form.reset();
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Erro ao criar categoria:', error);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center space-x-2">
          <Tag className="h-5 w-5" />
          <span>Categorias Financeiras</span>
        </CardTitle>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Nova Categoria
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Nova Categoria</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Categoria</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: Marketing, Vendas..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="receita">Receita</SelectItem>
                          <SelectItem value="despesa">Despesa</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createCategory.isPending}
                >
                  {createCategory.isPending ? 'Salvando...' : 'Salvar Categoria'}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-4">Carregando categorias...</div>
        ) : (
          <div className="space-y-2">
            {categories?.map(category => (
              <div key={category.id} className="flex items-center justify-between p-2 border rounded-lg">
                <span className="font-medium">{category.name}</span>
                <Badge variant={category.type === 'receita' ? 'default' : 'secondary'}>
                  {category.type}
                </Badge>
              </div>
            ))}
            {!categories?.length && (
              <div className="text-center py-4 text-muted-foreground dark:text-muted-foreground/70">
                Nenhuma categoria encontrada
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
