import { useState, useEffect, useMemo } from 'react';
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
  FormDescription,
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
import { COLOR_TAGS } from '../../types/dof.types';
import { PRODUCT_PROCESSING_TYPE_LABELS } from '../../types/product-processing.types';
import { useMadeirasParaDof } from '@/modules/erp/estoque/hooks/useMadeirasParaDof';
import { DofFileUploadInline } from './DofFileUploadInline';
import { StockDistributionSection, type StockPieceDistribution } from './StockDistributionSection';
import { toast } from 'sonner';

export type CreateDofLoteDialogRefactoredProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  companyId?: string;
};

export function CreateDofLoteDialogRefactored({ 
  open, 
  onOpenChange, 
  companyId 
}: CreateDofLoteDialogRefactoredProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('');
  const [selectedProcessingType, setSelectedProcessingType] = useState<string>('');
  const [stockDistribution, setStockDistribution] = useState<StockPieceDistribution[]>([]);
  
  const isControlled = typeof open === 'boolean';
  const effectiveOpen = isControlled ? open! : internalOpen;
  const setOpen = (value: boolean) => {
    if (isControlled) onOpenChange?.(value);
    else setInternalOpen(value);
    
    if (!value) {
      form.reset();
      setSelectedSpeciesId('');
      setSelectedProcessingType('');
    }
  };

  const form = useForm<CreateDofLoteFormData>({
    resolver: zodResolver(createDofLoteSchema),
    defaultValues: {
      dof_number: '',
      color_tag: undefined,
      species_id: '',
      product_processing_type: undefined,
      supplier_id: undefined,
      unit: 'm3',
      initial_quantity: 0,
      unit_price: 0,
      total_price: 0,
      entry_date: new Date(),
      notes: '',
      dof_file_url: '',
      nota_fiscal_url: '',
      romaneio_url: '',
    },
  });

  const { data: suppliers = [] } = useSuppliers(companyId);
  // Buscar madeiras da tabela mod_estoque_produto_madeira com mostrar_no_dof = true
  const { data: madeirasParaDof = [] } = useMadeirasParaDof();
  
  // Converter madeiras para o formato esperado pelo select
  const speciesList = useMemo(() => {
    return madeirasParaDof.map(madeira => ({
      id: madeira.id,
      popular_name: madeira.nome_popular,
      scientific_name: madeira.nome_cientifico
    })).sort((a, b) => a.popular_name.localeCompare(b.popular_name));
  }, [madeirasParaDof]);
  
  const createMutation = useCreateDofLote(companyId || '');

  // Auto-calcular total_price
  const quantity = form.watch('initial_quantity');
  const unitPrice = form.watch('unit_price');
  
  useEffect(() => {
    const total = quantity * unitPrice;
    if (!isNaN(total) && total > 0) {
      form.setValue('total_price', total);
    }
  }, [quantity, unitPrice, form]);

  const onSubmit = async (data: CreateDofLoteFormData) => {
    console.log('=== onSubmit chamado ===');
    console.log('Dados do formulário:', data);
    console.log('Distribuição de estoque:', stockDistribution);
    
    try {
      await createMutation.mutateAsync({
        ...data,
        stockDistribution: stockDistribution.length > 0 ? stockDistribution : undefined
      });
      toast.success('DOF cadastrado com sucesso!');
      setOpen(false);
      setStockDistribution([]);
    } catch (error) {
      console.error('Erro ao criar DOF:', error);
      toast.error('Erro ao cadastrar DOF');
    }
  };

  const handleFormError = (errors: any) => {
    console.log('=== Erros de validação ===', errors);
    const firstError = Object.values(errors)[0] as any;
    if (firstError?.message) {
      toast.error(`Erro de validação: ${firstError.message}`);
    } else {
      toast.error('Por favor, preencha todos os campos obrigatórios');
    }
  };

  const selectedSpecies = speciesList.find(s => s.id === selectedSpeciesId);

  return (
    <Dialog open={effectiveOpen} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90">
            <Plus className="mr-2 h-4 w-4" />
            Cadastrar novo DOF
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar Nova Carga DOF</DialogTitle>
          <DialogDescription>
            Preencha os dados da carga e anexe os documentos obrigatórios
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit, handleFormError)} className="space-y-6">
            {/* SEÇÃO 1: Identificação */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h3 className="font-semibold text-sm">Identificação da Carga</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="dof_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Número do DOF *</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: DOF-2024-001" {...field} />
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
                            <SelectValue placeholder="Selecione uma cor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {COLOR_TAGS.map((tag) => (
                            <SelectItem key={tag.value} value={tag.value}>
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-4 h-4 rounded"
                                  style={{ backgroundColor: tag.color }}
                                />
                                {tag.label}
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
            </div>

            {/* SEÇÃO 2: Espécie e Tipo */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h3 className="font-semibold text-sm">Espécie e Processamento</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="species_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Espécie (Nome Popular) *</FormLabel>
                      <Select 
                        onValueChange={(value) => {
                          field.onChange(value);
                          setSelectedSpeciesId(value);
                          // Preencher scientific_name se a espécie tiver
                          const selected = speciesList.find(s => s.id === value);
                          if (selected?.scientific_name) {
                            form.setValue('scientific_name', selected.scientific_name);
                          } else {
                            form.setValue('scientific_name', '');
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
                          {speciesList.map((species) => (
                            <SelectItem key={species.id} value={species.id}>
                              {species.popular_name}
                              {species.scientific_name && ` (${species.scientific_name})`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedSpecies && (
                  <FormItem>
                    <FormLabel>Nome Científico</FormLabel>
                    <Input 
                      value={selectedSpecies.scientific_name} 
                      disabled 
                      className="bg-muted"
                    />
                    <FormDescription className="text-xs">
                      Preenchido automaticamente
                    </FormDescription>
                  </FormItem>
                )}
              </div>

              <FormField
                control={form.control}
                name="product_processing_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Processamento *</FormLabel>
                    <Select 
                      onValueChange={(value) => {
                        field.onChange(value);
                        setSelectedProcessingType(value);
                      }} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(PRODUCT_PROCESSING_TYPE_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* SEÇÃO 3: Fornecedor */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h3 className="font-semibold text-sm">Fornecedor</h3>
              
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
            </div>

            {/* SEÇÃO 4: Quantidades e Valores */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h3 className="font-semibold text-sm">Quantidades e Valores</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="initial_quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Quantidade (m³) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0.00" 
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="unit_price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço Unitário (R$/m³) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0.00" 
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="total_price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preço Total (R$) *</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0.00" 
                          {...field}
                          disabled
                          className="bg-muted"
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Calculado automaticamente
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
                  <FormItem className="flex flex-col">
                    <FormLabel>Data de Entrada *</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={`w-full pl-3 text-left font-normal ${
                              !field.value && 'text-muted-foreground'
                            }`}
                          >
                            {field.value ? format(field.value, 'dd/MM/yyyy') : 'Selecione a data'}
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
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* SEÇÃO 5: Anexos */}
            <div className="space-y-4 p-4 border rounded-lg">
              <h3 className="font-semibold text-sm">Documentos Obrigatórios</h3>
              
              <DofFileUploadInline
                label="DOF"
                fileType="dof"
                required
                tempDofNumber={form.watch('dof_number') || 'temp'}
                onFileUploaded={(url) => form.setValue('dof_file_url', url)}
              />

              <DofFileUploadInline
                label="Nota Fiscal"
                fileType="nota_fiscal"
                required
                tempDofNumber={form.watch('dof_number') || 'temp'}
                onFileUploaded={(url) => form.setValue('nota_fiscal_url', url)}
              />

              <DofFileUploadInline
                label="Romaneio"
                fileType="romaneio"
                required
                tempDofNumber={form.watch('dof_number') || 'temp'}
                onFileUploaded={(url) => form.setValue('romaneio_url', url)}
              />
            </div>

            {/* SEÇÃO 6: Distribuição em Estoque */}
            <StockDistributionSection
              companyId={companyId || ''}
              maxVolume={form.watch('initial_quantity') || 0}
              speciesId={form.watch('species_id')}
              processingType={form.watch('product_processing_type')}
              onDistributionChange={setStockDistribution}
            />

            {/* SEÇÃO 7: Observações */}
            <div className="space-y-4 p-4 border rounded-lg">
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Observações adicionais sobre a carga..."
                        rows={3}
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* BOTÕES */}
            <div className="flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                disabled={createMutation.isPending}
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={createMutation.isPending}
                className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
              >
                {createMutation.isPending ? 'Salvando...' : 'Cadastrar DOF'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
