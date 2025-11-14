import { useState } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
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
import { Label } from '@/core/ui/library/label';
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
import { WOOD_ESSENCES, UNIT_OF_MEASURE } from '@/modules/erp/estoque/constants/wood';
import { COLOR_TAGS, DOF_FILE_TYPES } from '../../types/dof.types';
import { DofFileUpload } from './DofFileUpload';
import ProductForm from '@/modules/erp/estoque/components/ProductForm';

export type CreateDofLoteDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  companyId?: string;
};

export function CreateDofLoteDialog({ open, onOpenChange, companyId }: CreateDofLoteDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [step, setStep] = useState<'form' | 'files' | 'products'>('form');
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
      setStep('form');
      setCreatedDofId('');
      setCreatedDofNumber('');
      setCreatedDofColor('');
      setFilesUploaded({ nota_fiscal: false, dof: false, romaneio: false });
      setShowProductForm(false);
    }
  };

  const form = useForm<CreateDofLoteFormData>({
    resolver: zodResolver(createDofLoteSchema),
    defaultValues: {
      dof_number: '',
      color_tag: undefined,
      wood_species: undefined,
      supplier_id: undefined,
      product_id: undefined,
      unit: 'm3',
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

  const onSubmit = async (data: CreateDofLoteFormData) => {
    const result = await createMutation.mutateAsync({
      dof_number: data.dof_number,
      color_tag: data.color_tag,
      wood_species: data.wood_species || undefined,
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
    
    // Salvar dados e ir para próxima etapa
    setCreatedDofId(result.id);
    setCreatedDofNumber(data.dof_number);
    setCreatedDofColor(data.color_tag);
    setStep('files');
  };

  const handleFileUploaded = (fileType: 'nota_fiscal' | 'dof' | 'romaneio') => {
    setFilesUploaded(prev => ({ ...prev, [fileType]: true }));
  };

  const allFilesUploaded = filesUploaded.nota_fiscal && filesUploaded.dof && filesUploaded.romaneio;

  const handleFinishFiles = () => {
    if (!allFilesUploaded) {
      return;
    }
    setStep('pieces');
  };

  const handleClosePiecesModal = () => {
    form.reset();
    setOpen(false);
  };

  return (
    <>
      <Dialog open={effectiveOpen} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90">
            <Plus className="h-4 w-4 mr-2" />
            Registrar Nova Carga (DOF)
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[hsl(var(--barao-madeiras))]">
            Registrar Nova Carga DOF
          </DialogTitle>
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
                      <Input placeholder="Ex: DOF-123456" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Cor/Etiqueta */}
              <FormField
                control={form.control}
                name="color_tag"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cor de Identificação *</FormLabel>
                    <div className="flex gap-2 flex-wrap">
                      {COLOR_TAGS.map((color) => (
                        <button
                          key={color.value}
                          type="button"
                          onClick={() => field.onChange(color.value)}
className={`w-8 h-8 rounded-full border-2 transition-all ${field.value === color.value ? 'border-[hsl(var(--barao-madeiras))] ring-2 ring-[hsl(var(--barao-madeiras))]/30 scale-110' : 'border-border hover:scale-105'}`}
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

            {/* Espécie da Madeira */}
            <FormField
              control={form.control}
              name="wood_species"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Espécie da Madeira</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a espécie" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {WOOD_ESSENCES.map((species) => (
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

            <div className="grid grid-cols-2 gap-4">
              {/* Fornecedor */}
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

              {/* Produto Associado */}
              <FormField
                control={form.control}
                name="product_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Produto Associado</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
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
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={UNIT_OF_MEASURE.UN}>Unidade (un)</SelectItem>
                        <SelectItem value={UNIT_OF_MEASURE.M2}>Metro Quadrado (m²)</SelectItem>
                        <SelectItem value={UNIT_OF_MEASURE.M3}>Metro Cúbico (m³)</SelectItem>
                        <SelectItem value={UNIT_OF_MEASURE.M}>Metro Linear (m)</SelectItem>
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
                        placeholder="0.00"
                        {...field}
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
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Botões */}
            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
              >
                {createMutation.isPending ? 'Registrando...' : 'Avançar para Documentos'}
              </Button>
            </div>
          </form>
        </Form>

        {step === 'files' && (
          <div className="space-y-6">
            <div className="space-y-4">
              {DOF_FILE_TYPES.map((fileType) => (
                <div key={fileType.value} className="space-y-2">
                  <DofFileUpload
                    dofLoteId={createdDofId}
                    fileType={fileType.value}
                    label={fileType.label}
                    required={fileType.required}
                    onUploaded={() => handleFileUploaded(fileType.value)}
                  />
                </div>
              ))}
            </div>

            {allFilesUploaded && (
              <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                <p className="text-sm text-green-800 dark:text-green-200">
                  Todos os documentos foram anexados com sucesso!
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  setOpen(false);
                }}
              >
                Finalizar Depois
              </Button>
              <Button
                onClick={() => {
                  setShowProductForm(true);
                }}
                disabled={!allFilesUploaded}
                className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
              >
                Cadastrar Peças no Estoque
              </Button>
            </div>
          </div>
        )}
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

export default CreateDofLoteDialog;
