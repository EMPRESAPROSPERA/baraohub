import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/core/ui/library/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/core/ui/library/form';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Textarea } from '@/core/ui/library/textarea';
import { Plus, Upload } from 'lucide-react';
import { useCreateDofLote } from '../../hooks/useDofLotes';
import { COLOR_TAGS } from '../../types/dof.types';
import { useSuppliers } from '@/modules/cadastros/hooks/suppliers/useSuppliers';
import { useProducts } from '@/modules/cadastros/hooks/products/useProducts';

const formSchema = z.object({
  dof_number: z.string().min(1, 'Número do DOF é obrigatório'),
  color_tag: z.string().min(1, 'Cor é obrigatória'),
  wood_species: z.string().optional(),
  supplier_id: z.string().optional(),
  product_id: z.string().min(1, 'Produto é obrigatório'),
  unit: z.enum(['m3', 'un'], { required_error: 'Selecione a unidade' }),
  initial_quantity: z.coerce.number().positive('Quantidade deve ser maior que zero'),
  entry_date: z.string().min(1, 'Data de entrada é obrigatória'),
  dof_file_url: z.string().url('URL inválida').optional().or(z.literal('')),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function CreateDofLoteDialog() {
  const [open, setOpen] = useState(false);
  const createLote = useCreateDofLote();
  const { data: suppliers } = useSuppliers();
  const { data: products } = useProducts();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      dof_number: '',
      color_tag: '',
      wood_species: '',
      supplier_id: '',
      product_id: '',
      unit: 'm3',
      initial_quantity: 0,
      entry_date: new Date().toISOString().split('T')[0],
      dof_file_url: '',
      notes: '',
    },
  });

  // Filtrar apenas produtos de madeira nativa (require_dof = true)
  const nativeWoodProducts = products?.filter(p => p.require_dof) || [];

  const onSubmit = async (values: FormValues) => {
    try {
      await createLote.mutateAsync({
        ...values,
        supplier_id: values.supplier_id || undefined,
        dof_file_url: values.dof_file_url || undefined,
      });
      form.reset();
      setOpen(false);
    } catch (error) {
      // Error já tratado no hook
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90">
          <Plus className="h-4 w-4 mr-2" />
          Registrar Nova Carga (DOF)
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[hsl(var(--barao-madeiras))]">
            🌳 Registrar Nova Carga DOF
          </DialogTitle>
          <DialogDescription>
            Cadastre um lote de madeira nativa com DOF e alimente o estoque do produto selecionado
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dof_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número do DOF *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 123456789" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="color_tag"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cor de Identificação *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a cor" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {COLOR_TAGS.map((color) => (
                          <SelectItem key={color.value} value={color.value}>
                            <div className="flex items-center gap-2">
                              <div
                                className="w-3 h-3 rounded-full border"
                                style={{ backgroundColor: color.color }}
                              />
                              {color.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="wood_species"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Espécie de Madeira</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Eucalipto, Pinus" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="product_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Produto (opcional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o produto" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products?.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="product_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Produto a Alimentar *</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o produto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {nativeWoodProducts.length === 0 ? (
                        <SelectItem value="none" disabled>
                          Nenhum produto de madeira nativa encontrado
                        </SelectItem>
                      ) : (
                        nativeWoodProducts.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.sku} - {product.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Selecione o produto do estoque que receberá esta carga
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="supplier_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fornecedor (opcional)</FormLabel>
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
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidade de Medida *</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="m3">m³ (Metro Cúbico)</SelectItem>
                        <SelectItem value="un">un (Peças/Unidades)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Defina como medir este lote
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="initial_quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantidade Inicial *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Ex: 100"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Qtd. total da carga
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="entry_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Data de Entrada *</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dof_file_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL do PDF do DOF (opcional)</FormLabel>
                  <FormControl>
                    <div className="flex gap-2">
                      <Input placeholder="https://..." {...field} />
                      <Button type="button" variant="outline" size="icon">
                        <Upload className="h-4 w-4" />
                      </Button>
                    </div>
                  </FormControl>
                  <FormDescription>
                    Cole a URL do arquivo PDF do DOF ou faça upload
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Informações adicionais sobre o lote..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createLote.isPending}>
                {createLote.isPending ? 'Registrando...' : 'Registrar Lote'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
