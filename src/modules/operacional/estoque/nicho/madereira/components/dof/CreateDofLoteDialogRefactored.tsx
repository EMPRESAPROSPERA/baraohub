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
import { useMadeirasParaDof } from '@/modules/operacional/estoque-erp/nicho/madereira/hooks/useMadeirasParaDof';
import { useMadeirasWithProductCount } from '@/modules/operacional/estoque-erp/nicho/madereira/hooks/useMadeirasWithProductCount';
import { DofFileUploadInline } from './DofFileUploadInline';
import { StockDistributionSection, type StockPieceDistribution } from './StockDistributionSection';
import { toast } from 'sonner';
import { useDebounce } from '@/core/hooks/useDebounce';
import { useCheckDofExists } from '../../hooks/useCheckDofExists';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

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
  const [isDistributionValid, setIsDistributionValid] = useState(false);
  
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
      color_tag: '', // String vazia em vez de undefined para evitar warning de controlled/uncontrolled
      species_id: '',
      product_processing_type: '', // String vazia em vez de undefined
      supplier_id: '', // String vazia em vez de undefined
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

  // Obter companyId do contexto se não foi fornecido como prop
  const { data: companyScopeData } = useCompanyScope();
  const effectiveCompanyId = companyId || companyScopeData?.companyId || '';

  const { data: suppliers = [] } = useSuppliers(effectiveCompanyId);
  // Buscar madeiras da tabela mod_estoque_produto_madeira com mostrar_no_dof = true
  const { data: madeirasParaDof = [] } = useMadeirasParaDof();
  const { data: productCountMap = new Map() } = useMadeirasWithProductCount();
  
  // Converter madeiras para o formato esperado pelo select
    const speciesList = useMemo(() => {
    return madeirasParaDof.map(madeira => {
      const productCount = productCountMap.get(madeira.id) || 0;
      return {
        id: madeira.id,
        popular_name: madeira.nome_popular,
        scientific_name: madeira.nome_cientifico,
        productCount: productCount
      };
    }).sort((a, b) => a.popular_name.localeCompare(b.popular_name));
  }, [madeirasParaDof, productCountMap]);
  
  const createMutation = useCreateDofLote(effectiveCompanyId);

  // Validação em tempo real do número do DOF
  const dofNumber = form.watch('dof_number');
  const debouncedDofNumber = useDebounce(dofNumber, 500); // Aguardar 500ms após parar de digitar
  const { data: dofCheckResult, isLoading: isCheckingDof } = useCheckDofExists(
    debouncedDofNumber,
    effectiveCompanyId,
    !!debouncedDofNumber?.trim() && debouncedDofNumber.length >= 3 && !!effectiveCompanyId // Só verificar se tiver pelo menos 3 caracteres e companyId válido
  );

  // Efeito para atualizar erro do formulário quando DOF duplicado for detectado
  useEffect(() => {
    const trimmedDof = debouncedDofNumber?.trim();
    
    // Não processar se estiver verificando ou não tiver número suficiente
    if (isCheckingDof || !trimmedDof || trimmedDof.length < 3) {
      // Limpar erro se o campo estiver vazio ou muito curto
      if (!trimmedDof && form.formState.errors.dof_number?.type === 'manual') {
        form.clearErrors('dof_number');
      }
      return;
    }
    
    // Processar resultado da verificação
    if (dofCheckResult !== undefined) {
      if (dofCheckResult?.exists) {
        form.setError('dof_number', {
          type: 'manual',
          message: 'Já existe uma carga cadastrada com este número de DOF'
        });
      } else if (dofCheckResult?.exists === false) {
        // Limpar erro manual se o DOF não existir
        if (form.formState.errors.dof_number?.type === 'manual') {
          form.clearErrors('dof_number');
        }
      }
    }
  }, [dofCheckResult, debouncedDofNumber, isCheckingDof, form]);

  // Auto-calcular total_price
  const quantity = form.watch('initial_quantity');
  const unitPrice = form.watch('unit_price');
  
  useEffect(() => {
    const total = quantity * unitPrice;
    if (!isNaN(total)) {
      form.setValue('total_price', total, { shouldValidate: true });
    }
  }, [quantity, unitPrice, form]);

  const onSubmit = async (data: CreateDofLoteFormData) => {
    console.log('=== onSubmit chamado ===');
    console.log('Dados do formulário:', data);
    console.log('Distribuição de estoque:', stockDistribution);
    
    try {
      // Validar distribuição de estoque antes de enviar
      if (stockDistribution && stockDistribution.length > 0) {
        // 1. Validar dimensões das peças
        const invalidPieces = stockDistribution.filter(piece => {
          const hasInvalidLength = !piece.length || piece.length <= 0;
          const hasInvalidWidth = !piece.width || piece.width <= 0;
          const hasInvalidThickness = !piece.thickness || piece.thickness <= 0;
          const hasInvalidQuantity = !piece.quantity || piece.quantity <= 0;
          
          return hasInvalidLength || hasInvalidWidth || hasInvalidThickness || hasInvalidQuantity;
        });
        
        if (invalidPieces.length > 0) {
          const invalidPiece = invalidPieces[0];
          let errorMessage = `Produto "${invalidPiece.product_name}" tem dimensões inválidas:\n`;
          
          if (!invalidPiece.length || invalidPiece.length <= 0) {
            errorMessage += `- Comprimento deve ser maior que zero (valor: ${invalidPiece.length}m)\n`;
          }
          if (!invalidPiece.width || invalidPiece.width <= 0) {
            errorMessage += `- Largura deve ser maior que zero (valor: ${invalidPiece.width}cm)\n`;
          }
          if (!invalidPiece.thickness || invalidPiece.thickness <= 0) {
            errorMessage += `- Espessura deve ser maior que zero (valor: ${invalidPiece.thickness}cm)\n`;
          }
          if (!invalidPiece.quantity || invalidPiece.quantity <= 0) {
            errorMessage += `- Quantidade deve ser maior que zero (valor: ${invalidPiece.quantity})\n`;
          }
          
          toast.error(errorMessage.trim(), { duration: 5000 });
          return; // Não enviar o formulário
        }

        // 2. Validar volume total com tolerância de 10%
        const maxVolume = data.initial_quantity || 0;
        const tolerance = 0.1; // 10%
        const minVolume = maxVolume * (1 - tolerance); // 90%
        const maxVolumeWithTolerance = maxVolume * (1 + tolerance); // 110%

        const calculateTotalVolume = (pieces: StockPieceDistribution[]): number => {
          return pieces.reduce((sum, piece) => {
            const lengthM = piece.length;
            const widthM = piece.width / 100; // cm para metros
            const thicknessM = piece.thickness / 100; // cm para metros
            const volume = lengthM * widthM * thicknessM * piece.quantity;
            return sum + volume;
          }, 0);
        };

        const totalVolume = calculateTotalVolume(stockDistribution);

        if (totalVolume < minVolume) {
          toast.error(
            `Volume total (${totalVolume.toFixed(3)} m³) está abaixo do mínimo permitido (${minVolume.toFixed(3)} m³). ` +
            `Faltam ${(minVolume - totalVolume).toFixed(3)} m³.`,
            { duration: 5000 }
          );
          return; // Não enviar o formulário
        }

        if (totalVolume > maxVolumeWithTolerance) {
          toast.error(
            `Volume total (${totalVolume.toFixed(3)} m³) excede o máximo permitido (${maxVolumeWithTolerance.toFixed(3)} m³). ` +
            `Excesso de ${(totalVolume - maxVolumeWithTolerance).toFixed(3)} m³.`,
            { duration: 5000 }
          );
          return; // Não enviar o formulário
        }
      }
      
      // Formatar data para string no formato esperado pelo backend
      const formattedData = {
        ...data,
        entry_date: data.entry_date ? format(data.entry_date, 'yyyy-MM-dd') : '',
        // Limpar supplier_id se estiver vazio
        supplier_id: data.supplier_id && data.supplier_id.trim() !== '' ? data.supplier_id : undefined,
        // Garantir que scientific_name seja string
        scientific_name: data.scientific_name || '',
      };
      
      console.log('Dados formatados para envio:', formattedData);
      
      await createMutation.mutateAsync({
        ...formattedData,
        stockDistribution: stockDistribution.length > 0 ? stockDistribution : undefined
      });
      // Não precisa do toast aqui, o hook já mostra
      setOpen(false);
      setStockDistribution([]);
    } catch (error: any) {
      console.error('Erro ao criar DOF:', error);
      
      // Extrair mensagem de erro mais detalhada
      let errorTitle = 'Erro ao cadastrar DOF';
      let errorDescription = '';
      
      // Verificar se o erro tem título e detalhes customizados (erro de validação de volume)
      if ((error as any)?.title && (error as any)?.details) {
        errorTitle = (error as any).title;
        errorDescription = (error as any).details;
      } else if (error?.message) {
        // Extrair título e detalhes se a mensagem tiver múltiplas linhas
        const lines = error.message.split('\n').filter(line => line.trim());
        if (lines.length > 1) {
          errorTitle = lines[0];
          errorDescription = lines.slice(1).join('\n').trim();
        } else {
          errorTitle = error.message;
        }
      } else if (error?.error?.message) {
        errorTitle = error.error.message;
      } else if (typeof error === 'string') {
        errorTitle = error;
      } else if (error?.code) {
        errorTitle = `Erro ${error.code}`;
        errorDescription = error.message || 'Erro desconhecido';
      } else if (error?.details) {
        errorTitle = 'Erro';
        errorDescription = error.details;
      } else if (error?.hint) {
        errorTitle = 'Erro';
        errorDescription = error.hint;
      }
      
      // Log detalhado do erro (apenas em desenvolvimento)
      if (process.env.NODE_ENV === 'development') {
        console.error('=== DETALHES COMPLETOS DO ERRO ===');
        console.error('Erro completo:', error);
        console.error('Tipo do erro:', typeof error);
        console.error('É instância de Error?', error instanceof Error);
        console.error('Keys do objeto erro:', Object.keys(error || {}));
        console.error('Título:', errorTitle);
        console.error('Descrição:', errorDescription);
        console.error('Code:', error?.code);
        console.error('Details:', error?.details);
        console.error('Hint:', error?.hint);
        console.error('Message:', error?.message);
        console.error('Error object:', error?.error);
        console.error('Response:', error?.response);
        console.error('Data:', error?.data);
        console.error('Stack:', error?.stack);
        
        // Tentar stringify para ver tudo
        try {
          console.error('Erro como JSON:', JSON.stringify(error, null, 2));
        } catch (e) {
          console.error('Não foi possível serializar o erro:', e);
        }
      }
      
      // Exibir toast com título e descrição se disponível
      if (errorDescription) {
        toast.error(errorTitle, {
          description: errorDescription,
          duration: 10000, // 10 segundos para mensagens longas
        });
      } else {
        toast.error(errorTitle, {
          duration: 5000,
        });
      }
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

  // Verificar se todos os campos obrigatórios estão preenchidos
  const watchedValues = form.watch();
  // Calcular volume total da distribuição para validação
  const calculateTotalVolume = (pieces: StockPieceDistribution[]): number => {
    return pieces.reduce((sum, piece) => {
      const lengthM = piece.length;
      const widthM = piece.width / 100; // cm para metros
      const thicknessM = piece.thickness / 100; // cm para metros
      const volume = lengthM * widthM * thicknessM * piece.quantity;
      return sum + volume;
    }, 0);
  };

  const isFormValid = useMemo(() => {
    const hasDofNumber = !!watchedValues.dof_number?.trim();
    const hasColorTag = !!watchedValues.color_tag;
    const hasSpeciesId = !!watchedValues.species_id;
    const hasProcessingType = !!watchedValues.product_processing_type;
    const hasQuantity = (watchedValues.initial_quantity || 0) > 0;
    const hasUnitPrice = (watchedValues.unit_price || 0) > 0;
    const hasTotalPrice = (watchedValues.total_price || 0) > 0;
    const hasEntryDate = !!watchedValues.entry_date;
    const hasDofFile = !!watchedValues.dof_file_url?.trim();
    const hasNotaFiscal = !!watchedValues.nota_fiscal_url?.trim();
    const hasRomaneio = !!watchedValues.romaneio_url?.trim();

    // Validar distribuição de estoque se houver
    let isDistributionVolumeValid = true;
    if (stockDistribution && stockDistribution.length > 0) {
      const maxVolume = watchedValues.initial_quantity || 0;
      if (maxVolume > 0) {
        const tolerance = 0.1; // 10%
        const minVolume = maxVolume * (1 - tolerance); // 90%
        const maxVolumeWithTolerance = maxVolume * (1 + tolerance); // 110%
        const totalVolume = calculateTotalVolume(stockDistribution);
        
        // Verificar se todas as peças têm dimensões válidas
        const allPiecesValid = stockDistribution.every(piece => 
          piece.product_id && 
          piece.length > 0 && 
          piece.width > 0 && 
          piece.thickness > 0 && 
          piece.quantity > 0
        );
        
        isDistributionVolumeValid = allPiecesValid && 
          totalVolume >= minVolume && 
          totalVolume <= maxVolumeWithTolerance;
      }
    }

    const isValid = hasDofNumber && hasColorTag && hasSpeciesId && hasProcessingType &&
           hasQuantity && hasUnitPrice && hasTotalPrice && hasEntryDate &&
           hasDofFile && hasNotaFiscal && hasRomaneio &&
           isDistributionVolumeValid; // Incluir validação de volume da distribuição

    // Debug: logar campos faltando
    if (!isValid) {
      const missingFields = [];
      if (!hasDofNumber) missingFields.push('DOF Number');
      if (!hasColorTag) missingFields.push('Color Tag');
      if (!hasSpeciesId) missingFields.push('Species ID');
      if (!hasProcessingType) missingFields.push('Processing Type');
      if (!hasQuantity) missingFields.push('Quantity');
      if (!hasUnitPrice) missingFields.push('Unit Price');
      if (!hasTotalPrice) missingFields.push('Total Price');
      if (!hasEntryDate) missingFields.push('Entry Date');
      if (!hasDofFile) missingFields.push('DOF File');
      if (!hasNotaFiscal) missingFields.push('Nota Fiscal');
      if (!hasRomaneio) missingFields.push('Romaneio');
      console.log('[CreateDofLoteDialog] Campos faltando:', missingFields);
      console.log('[CreateDofLoteDialog] Valores atuais:', {
        dof_number: watchedValues.dof_number,
        color_tag: watchedValues.color_tag,
        species_id: watchedValues.species_id,
        product_processing_type: watchedValues.product_processing_type,
        initial_quantity: watchedValues.initial_quantity,
        unit_price: watchedValues.unit_price,
        total_price: watchedValues.total_price,
        entry_date: watchedValues.entry_date,
        dof_file_url: watchedValues.dof_file_url,
        nota_fiscal_url: watchedValues.nota_fiscal_url,
        romaneio_url: watchedValues.romaneio_url,
      });
    }

    return isValid;
  }, [
    watchedValues,
    stockDistribution,
  ]);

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
                        <Input 
                          placeholder="Ex: DOF-2024-001" 
                          {...field}
                          onChange={(e) => {
                            field.onChange(e);
                            // Limpar erro manual quando o usuário começar a digitar novamente
                            // Mas só se não estiver verificando no momento
                            if (!isCheckingDof && form.formState.errors.dof_number?.type === 'manual') {
                              form.clearErrors('dof_number');
                            }
                          }}
                          onBlur={field.onBlur}
                          className={
                            form.formState.errors.dof_number?.type === 'manual' 
                              ? 'border-destructive focus-visible:ring-destructive' 
                              : ''
                          }
                        />
                      </FormControl>
                      {isCheckingDof && debouncedDofNumber?.trim() && debouncedDofNumber.length >= 3 && (
                        <FormDescription className="text-xs text-muted-foreground flex items-center gap-1">
                          <span className="animate-pulse">●</span>
                          Verificando disponibilidade...
                        </FormDescription>
                      )}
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
                          {speciesList.filter(species => species.id && species.id.trim() !== '').map((species) => (
                              <SelectItem key={species.id} value={species.id}>
                                <span className="flex items-center gap-2">
                                  <span>{species.popular_name}{species.scientific_name && ` (${species.scientific_name})`}</span>
                                  {species.productCount === 0 ? (
                                    <span className="text-xs text-muted-foreground italic">(sem produtos)</span>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">({species.productCount} {species.productCount === 1 ? 'produto' : 'produtos'})</span>
                                  )}
                                </span>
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
                        {suppliers.filter(supplier => supplier.id && supplier.id.trim() !== '').map((supplier) => (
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
                  render={({ field }) => {
                    // Converter valor numérico para string com vírgula para exibição
                    const displayValue = field.value 
                      ? String(field.value).replace('.', ',')
                      : '';
                    
                    return (
                      <FormItem>
                        <FormLabel>Quantidade (m³) *</FormLabel>
                        <FormControl>
                          <Input 
                            type="text"
                            inputMode="decimal"
                            placeholder="0,00" 
                            value={displayValue}
                            onChange={(e) => {
                              // Aceitar vírgula ou ponto, converter para ponto internamente
                              const inputValue = e.target.value
                                .replace(/[^\d,.-]/g, '') // Remove caracteres inválidos
                                .replace(',', '.'); // Converte vírgula para ponto
                              
                              // Permitir múltiplos pontos, mas manter apenas o primeiro
                              const parts = inputValue.split('.');
                              const normalizedValue = parts.length > 2 
                                ? parts[0] + '.' + parts.slice(1).join('')
                                : inputValue;
                              
                              const numValue = parseFloat(normalizedValue);
                              field.onChange(isNaN(numValue) ? 0 : numValue);
                            }}
                            onBlur={field.onBlur}
                            onFocus={(e) => {
                              // Ao focar, selecionar todo o texto para facilitar edição
                              e.target.select();
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name="unit_price"
                  render={({ field }) => {
                    // Converter valor numérico para string com vírgula para exibição
                    const displayValue = field.value 
                      ? String(field.value).replace('.', ',')
                      : '';
                    
                    return (
                      <FormItem>
                        <FormLabel>Preço Unitário (R$/m³) *</FormLabel>
                        <FormControl>
                          <Input 
                            type="text"
                            inputMode="decimal"
                            placeholder="0,00" 
                            value={displayValue}
                            onChange={(e) => {
                              // Aceitar vírgula ou ponto, converter para ponto internamente
                              const inputValue = e.target.value
                                .replace(/[^\d,.-]/g, '') // Remove caracteres inválidos
                                .replace(',', '.'); // Converte vírgula para ponto
                              
                              // Permitir múltiplos pontos, mas manter apenas o primeiro
                              const parts = inputValue.split('.');
                              const normalizedValue = parts.length > 2 
                                ? parts[0] + '.' + parts.slice(1).join('')
                                : inputValue;
                              
                              const numValue = parseFloat(normalizedValue);
                              field.onChange(isNaN(numValue) ? 0 : numValue);
                            }}
                            onBlur={field.onBlur}
                            onFocus={(e) => {
                              // Ao focar, selecionar todo o texto para facilitar edição
                              e.target.select();
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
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
              companyId={effectiveCompanyId}
              maxVolume={form.watch('initial_quantity') || 0}
              madeiraId={form.watch('species_id')}
              onDistributionChange={setStockDistribution}
              onValidationChange={setIsDistributionValid}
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
            <div className="space-y-2">
              {!isFormValid && (() => {
                const missingFields = [];
                if (!watchedValues.dof_number?.trim()) missingFields.push('Número do DOF');
                if (!watchedValues.color_tag) missingFields.push('Cor de Identificação');
                if (!watchedValues.species_id) missingFields.push('Espécie (Nome Popular)');
                if (!watchedValues.product_processing_type) missingFields.push('Tipo de Processamento');
                if (!(watchedValues.initial_quantity || 0) > 0) missingFields.push('Quantidade (m³)');
                if (!(watchedValues.unit_price || 0) > 0) missingFields.push('Preço Unitário');
                if (!(watchedValues.total_price || 0) > 0) missingFields.push('Preço Total');
                if (!watchedValues.entry_date) missingFields.push('Data de Entrada');
                if (!watchedValues.dof_file_url?.trim()) missingFields.push('Arquivo DOF');
                if (!watchedValues.nota_fiscal_url?.trim()) missingFields.push('Nota Fiscal');
                if (!watchedValues.romaneio_url?.trim()) missingFields.push('Romaneio');
                
                // Validar distribuição de estoque
                if (stockDistribution && stockDistribution.length > 0) {
                  const maxVolume = watchedValues.initial_quantity || 0;
                  if (maxVolume > 0) {
                    const tolerance = 0.1;
                    const minVolume = maxVolume * (1 - tolerance);
                    const maxVolumeWithTolerance = maxVolume * (1 + tolerance);
                    const totalVolume = calculateTotalVolume(stockDistribution);
                    const allPiecesValid = stockDistribution.every(piece => 
                      piece.product_id && 
                      piece.length > 0 && 
                      piece.width > 0 && 
                      piece.thickness > 0 && 
                      piece.quantity > 0
                    );
                    const isVolumeValid = totalVolume >= minVolume && totalVolume <= maxVolumeWithTolerance;
                    
                    if (!allPiecesValid) {
                      missingFields.push('Distribuição de estoque: algumas peças têm dimensões inválidas');
                    } else if (!isVolumeValid) {
                      if (totalVolume < minVolume) {
                        missingFields.push(`Distribuição de estoque: volume abaixo do mínimo (faltam ${(minVolume - totalVolume).toFixed(3)} m³)`);
                      } else {
                        missingFields.push(`Distribuição de estoque: volume acima do máximo (excesso de ${(totalVolume - maxVolumeWithTolerance).toFixed(3)} m³)`);
                      }
                    }
                  }
                }
                
                return missingFields.length > 0 ? (
                  <div className="text-xs text-muted-foreground p-2 bg-muted rounded">
                    <p className="font-medium mb-1">Campos obrigatórios faltando:</p>
                    <ul className="list-disc list-inside space-y-0.5">
                      {missingFields.map((field, index) => (
                        <li key={index} className={field.includes('Distribuição') ? 'text-destructive font-medium' : ''}>
                          {field}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null;
              })()}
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
                    disabled={createMutation.isPending || !isFormValid}
                    className="bg-[hsl(var(--barao-madeiras))] hover:bg-[hsl(var(--barao-madeiras))]/90"
                >
                  {createMutation.isPending ? 'Salvando...' : 'Cadastrar DOF'}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

