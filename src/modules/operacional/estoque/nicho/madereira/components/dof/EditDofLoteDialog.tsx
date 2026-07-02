import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/core/ui/library/form';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import { Textarea } from '@/core/ui/library/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { type CreateDofLoteFormData, createDofLoteSchema } from '../../schemas/dof.schema';
import { useUpdateDofLote } from '../../hooks/useUpdateDofLote';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useMadeirasParaDof } from '@/modules/operacional/estoque/nicho/madereira/hooks/useMadeirasParaDof';
import { useSuppliers } from '../../hooks/useSuppliers';
import { COLOR_TAGS } from '../../types/dof.types';
import { format } from 'date-fns';
import { DofLotePiecesSection } from './DofLotePiecesSection';
import { Separator } from '@/core/ui/library/separator';

interface EditDofLoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lote: unknown;
}

export function EditDofLoteDialog({ open, onOpenChange, lote }: EditDofLoteDialogProps) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId || '';
  const updateMutation = useUpdateDofLote(companyId);
  if (!lote) return null;
  // Usar madeiras da nova tabela mod_estoque_produto_madeira
  const { data: madeirasParaDof = [] } = useMadeirasParaDof();
  
  // Converter para o formato esperado (compatibilidade com mod_estoque_especies_catalogo via hook useCreateDofLote)
  const species = madeirasParaDof.map(m => ({
    id: m.id, // ID da mod_estoque_produto_madeira - será convertido para mod_estoque_especies_catalogo no hook
    popular_name: m.nome_popular,
    scientific_name: m.nome_cientifico
  }));
  const { data: suppliers } = useSuppliers(companyId);

  const form = useForm<CreateDofLoteFormData>({
    resolver: zodResolver(createDofLoteSchema),
    defaultValues: {
      dof_number: lote.dof_number || '',
      color_tag: lote.color_tag || undefined,
      species_id: lote.species_id || '',
      scientific_name: lote.scientific_name || '',
      supplier_id: lote.supplier_id || '',
      unit: 'm3',
      initial_quantity: lote.initial_quantity || 0,
      unit_price: lote.unit_price || 0,
      total_price: lote.total_price || 0,
      entry_date: lote.entry_date ? new Date(lote.entry_date) : new Date(),
      notes: lote.notes || '',
    },
  });

  const onSubmit = async (data: CreateDofLoteFormData) => {
    await updateMutation.mutateAsync({
      id: lote.id,
      data: {
        ...data,
        entry_date: data.entry_date ? format(data.entry_date, 'yyyy-MM-dd') : undefined,
      },
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar DOF</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="dof_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número do DOF</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Ex: DOF-2024-001" />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="color_tag"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Etiqueta de Cor</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma cor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COLOR_TAGS.map((tag) => (
                        <SelectItem key={tag.value} value={tag.value}>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-4 h-4 rounded-full border"
                              style={{ backgroundColor: tag.color }}
                            />
                            {tag.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="species_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Espécie (Nome Popular)</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value);
                      const selected = species?.find((s) => s.id === value);
                      if (selected) {
                        form.setValue('scientific_name', selected.scientific_name);
                      }
                    }}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a espécie" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {species?.map((sp) => (
                        <SelectItem key={sp.id} value={sp.id}>
                          {sp.popular_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="supplier_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fornecedor</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o fornecedor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {suppliers?.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <div className="grid grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="initial_quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantidade (m³)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => field.onChange(parseFloat(e.target.value))}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unit_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço Unitário</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        {...field}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value);
                          field.onChange(value);
                          const qty = form.getValues('initial_quantity');
                          form.setValue('total_price', value * qty);
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="total_price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço Total</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} readOnly />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                </FormItem>
              )}
            />

            <Separator className="my-2" />

            {/* Produtos vinculados a este DOF (peças) */}
            <DofLotePiecesSection lote={lote as any} />

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

