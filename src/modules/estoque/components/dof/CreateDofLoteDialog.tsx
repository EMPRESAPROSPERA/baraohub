import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Textarea } from '@/core/ui/library/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/core/ui/library/form';
import { Calendar } from '@/core/ui/library/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/core/ui/library/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { createDofLoteSchema, type CreateDofLoteFormData } from '../../schemas/dof.schema';
import { useCreateDofLote } from '../../hooks/useCreateDofLote';
import { useSuppliers } from '../../hooks/useSuppliers';
import { useCompanyProducts } from '@/modules/erp/estoque/hooks';
import { COLOR_TAGS, WOOD_SPECIES, ASSOCIATED_PRODUCT_TYPES } from '../../types/dof.types';
import { DofFileUpload } from './DofFileUpload';
import ProductForm from '@/modules/erp/estoque/components/ProductForm';

// Opções de unidades de medida para o select
const UNIT_OPTIONS = [
  { value: 'un', label: 'Unidade/Peça (un)' },
  { value: 'm3', label: 'Metro Cúbico (m³)' },
  { value: 'm2', label: 'Metro Quadrado (m²)' },
  { value: 'm', label: 'Metro Linear (m)' },
];

export type CreateDofLoteDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  companyId?: string;
};

export function CreateDofLoteDialog({ open, onOpenChange, companyId }: CreateDofLoteDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [createdDofId, setCreatedDofId] = useState<string>('');
  const [createdDofNumber, setCreatedDofNumber] = useState<string>('');
  const [createdDofColor, setCreatedDofColor] = useState<string>('');
  const [showProductForm, setShowProductForm] = useState(false);
  const [filesUploaded, setFilesUploaded] = useState({
    nota_fiscal: false,
    dof: false,
    romaneio: false
  });
  
  const isControlled = typeof open === 'boolean';

  const effectiveOpen = isControlled ? open! : internalOpen;
  const setOpen = (value: boolean) => {
    if (isControlled) onOpenChange?.(value);
    else setInternalOpen(value);
    
    // Reset ao fechar
    if (!value) {
      setCreatedDofId('');
      setCreatedDofNumber('');
      setCreatedDofColor('');
      setFilesUploaded({ nota_fiscal: false, dof: false, romaneio: false });
      setShowProductForm(false);
      form.reset();
    }
  };

  const form = useForm<CreateDofLoteFormData>({
    resolver: zodResolver(createDofLoteSchema),
    defaultValues: {
      dof_number: '',
      color_tag: undefined,
      wood_species: undefined,
      scientific_name: '',
      associated_product_type: undefined,
      supplier_id: undefined,
      product_id: undefined,
      unit: 'm3', // Fixado como Metro Cúbico
      initial_quantity: 0,
      unit_price: 0,
      total_price: 0,
      entry_date: new Date(),
      dof_file_url: '',
      notes: '',
    },
  });

  const { data: suppliers = [] } = useSuppliers(companyId);
  const { data: products = [] } = useCompanyProducts(companyId || '');
  const createMutation = useCreateDofLote(companyId || '');

  const woodProducts = products.filter(p => p.wood_essence);
  
  // Verifica se todos os arquivos obrigatórios foram enviados
  const allFilesUploaded = filesUploaded.nota_fiscal && filesUploaded.dof && filesUploaded.romaneio;

  const onSubmit = async (data: CreateDofLoteFormData) => {
    if (!createdDofId) {
      // Primeira submissão: criar DOF
      const result = await createMutation.mutateAsync({
        dof_number: data.dof_number,
        color_tag: data.color_tag,
        wood_species: data.wood_species || undefined,
        scientific_name: data.scientific_name || undefined,
        associated_product_type: data.associated_product_type || undefined,
        supplier_id: data.supplier_id || undefined,
        product_id: data.product_id || undefined,
        unit: data.unit,
        initial_quantity: data.initial_quantity,
        unit_price: data.unit_price,
        total_price: data.total_price,
        entry_date: format(data.entry_date, 'yyyy-MM-dd'),
        dof_file_url: data.dof_file_url || undefined,
        notes: data.notes || undefined,
      });

      setCreatedDofId(result.id);
      setCreatedDofNumber(result.dof_number);
      setCreatedDofColor(result.color_tag);
    } else {
      // Segunda submissão: abrir formulário de produtos
      setShowProductForm(true);
    }
  };

  const allFilesUploaded = filesUploaded.nota_fiscal && filesUploaded.dof && filesUploaded.romaneio;

  return (
    <>
      <Dialog open={effectiveOpen} onOpenChange={setOpen}>
        {!isControlled && (
          <DialogTrigger asChild>
            <Button className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90">
              <Plus className="h-4 w-4 mr-2" />
              Registrar Nova Carga DOF
            </Button>
          </DialogTrigger>
        )}

        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Nova Carga DOF</DialogTitle>
            <DialogDescription>
              Preencha os dados da carga de madeira nativa com rastreabilidade DOF
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Número do DOF */}
                <FormField
                  control={form.control}
                  name="dof_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número do DOF *</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ex: DOF-123456" 
                          {...field}
                          disabled={!!createdDofId}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Cor de Identificação */}
                <FormField
                  control={form.control}
                  name="color_tag"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cor de Identificação *</FormLabel>
                      <div className="flex flex-wrap gap-2 pt-2">
                        {COLOR_TAGS.map((color) => (
                          <button
                            key={color.value}
                            type="button"
                            onClick={() => field.onChange(color.value)}
                            disabled={!!createdDofId}
                            className={`w-8 h-8 rounded-full border-2 transition-all ${
                              field.value === color.value 
                                ? 'border-[hsl(var(--barao-madeiras))] ring-2 ring-[hsl(var(--barao-madeiras))]/30 scale-110' 
                                : 'border-border hover:scale-105'
                            } ${createdDofId ? 'opacity-50 cursor-not-allowed' : ''}`}
                            style={{ backgroundColor: color.color }}
                            title={color.label}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Espécie da Madeira (Nome Popular) */}
                <FormField
                  control={form.control}
                  name="wood_species"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Espécie de Madeira (Nome Popular)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!!createdDofId}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a espécie" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {WOOD_SPECIES.map((species) => (
                            <SelectItem key={species} value={species}>
                              {species}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Nome Científico */}
                <FormField
                  control={form.control}
                  name="scientific_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome Científico</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ex: Erisma uncinatum" 
                          {...field}
                          disabled={!!createdDofId}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Produto Associado */}
              <FormField
                control={form.control}
                name="associated_product_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Produto Associado</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={!!createdDofId}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o tipo de produto" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ASSOCIATED_PRODUCT_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                {/* Fornecedor */}
                <FormField
                  control={form.control}
                  name="supplier_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fornecedor</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!!createdDofId}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o fornecedor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {suppliers.map((supplier) => (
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

                {/* Produto Associado */}
                <FormField
                  control={form.control}
                  name="product_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Produto Associado</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!!createdDofId}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o produto" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {woodProducts.map((product) => (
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

              <div className="grid grid-cols-2 gap-4">
                {/* Unidade de Medida */}
                <FormField
                  control={form.control}
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unidade de Medida *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Metro Cúbico (m³)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Quantidade Inicial */}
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
                          placeholder="0"
                          {...field}
                          disabled={!!createdDofId}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Preço Unitário */}
                <FormField
                  control={form.control}
                  name="unit_price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço Unitário *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          disabled={!!createdDofId}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value) || 0;
                            field.onChange(value);
                            // Recalcular total
                            const quantity = form.getValues('initial_quantity');
                            if (quantity > 0) {
                              form.setValue('total_price', value * quantity);
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Preço Total */}
                <FormField
                  control={form.control}
                  name="total_price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço Total *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          disabled={!!createdDofId}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Data de Entrada */}
              <FormField
                control={form.control}
                name="entry_date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Data de Entrada *</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            disabled={!!createdDofId}
                            className={`w-full pl-3 text-left font-normal ${!field.value ? 'text-muted-foreground' : ''}`}
                          >
                            {field.value ? format(field.value, "dd/MM/yyyy") : "Selecione a data"}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date > new Date()}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Link PDF DOF */}
              <FormField
                control={form.control}
                name="dof_file_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Link do PDF do DOF</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        placeholder="https://exemplo.com/dof.pdf"
                        {...field}
                        disabled={!!createdDofId}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Observações */}
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Informações adicionais sobre a carga..."
                        className="resize-none"
                        rows={3}
                        {...field}
                        disabled={!!createdDofId}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Seção de Upload de Documentos - Aparece após criar DOF */}
              {createdDofId && (
                <div className="space-y-4 pt-4 border-t mt-6">
                  <div className="bg-green-50 dark:bg-green-950 p-3 rounded-lg">
                    <p className="text-sm font-semibold text-green-800 dark:text-green-200">
                      ✓ Carga DOF registrada com sucesso!
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-300 mt-1">
                      Agora faça upload dos documentos obrigatórios antes de cadastrar produtos
                    </p>
                  </div>

                  <DofFileUpload
                    dofLoteId={createdDofId}
                    fileType="nota_fiscal"
                    label="Nota Fiscal"
                    required
                    onUploaded={() => setFilesUploaded(prev => ({ ...prev, nota_fiscal: true }))}
                  />

                  <DofFileUpload
                    dofLoteId={createdDofId}
                    fileType="dof"
                    label="DOF"
                    required
                    onUploaded={() => setFilesUploaded(prev => ({ ...prev, dof: true }))}
                  />

                  <DofFileUpload
                    dofLoteId={createdDofId}
                    fileType="romaneio"
                    label="Romaneio"
                    required
                    onUploaded={() => setFilesUploaded(prev => ({ ...prev, romaneio: true }))}
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {createdDofId ? 'Finalizar Depois' : 'Cancelar'}
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || (createdDofId && !allFilesUploaded)}
                  className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
                >
                  {createMutation.isPending ? 'Salvando...' : createdDofId ? 'Cadastrar Produtos no Estoque' : 'Registrar Carga'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {showProductForm && (
        <ProductForm
          isOpen={showProductForm}
          onClose={() => {
            setShowProductForm(false);
            setOpen(false);
          }}
          currentCompanyId={companyId}
          editingProduct={null}
          dofNumber={createdDofNumber}
          dofColorTag={createdDofColor}
        />
      )}
    </>
  );
}
