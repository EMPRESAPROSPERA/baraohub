import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Plus, 
  FileText, 
  Boxes, 
  Info, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  TreePine,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/core/ui/library/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/core/ui/library/form";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert";

import { useCreateDofLote } from "../../hooks/useCreateDofLote";
import { useCheckDofExists } from "../../hooks/useCheckDofExists";
import { createDofLoteSchema, type CreateDofLoteFormData } from "../../schemas/dof.schema";
import { COLOR_TAGS } from "../../types/dof.types";
import { StockDistributionSection, type StockPieceDistribution } from "./StockDistributionSection";
import { DofFileUploadInline } from "./DofFileUploadInline";
import { useMadeirasParaDof } from "../../hooks/useMadeirasParaDof";
import { useMadeirasWithProductCount } from "../../hooks/useMadeirasWithProductCount";
import { useSuppliers } from "../../hooks/useSuppliers";

interface CreateDofLoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
}

export function CreateDofLoteDialogRefactored({ 
  open, 
  onOpenChange, 
  companyId 
}: CreateDofLoteDialogProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("infogerais");
  const [stockDistribution, setStockDistribution] = useState<StockPieceDistribution[]>([]);
  const [isDistributionValid, setIsDistributionValid] = useState(true);

  const form = useForm<CreateDofLoteFormData>({
    resolver: zodResolver(createDofLoteSchema),
    defaultValues: {
      dof_number: "",
      color_tag: "verde",
      species_id: "",
      product_processing_type: "madeira_serrada",
      unit: "m3",
      initial_quantity: 0,
      unit_price: 0,
      total_price: 0,
      entry_date: new Date(),
      notes: "",
      dof_file_url: "",
      nota_fiscal_url: "",
      romaneio_url: "",
    },
  });

  const dofNumber = form.watch("dof_number");
  const { data: dofCheck } = useCheckDofExists(dofNumber, companyId, !!dofNumber && dofNumber.length > 3);
  const speciesId = form.watch("species_id");
  const initialQty = form.watch("initial_quantity");
  const unitPrice = form.watch("unit_price");

  // Hooks de dados com companyId
  const { data: species = [] } = useMadeirasParaDof();
  const { data: productCounts } = useMadeirasWithProductCount();
  const { data: suppliers = [] } = useSuppliers(companyId);
  const createMutation = useCreateDofLote(companyId);

  // Atualizar preço total quando quantidade ou preço unitário mudar
  useEffect(() => {
    const total = (initialQty || 0) * (unitPrice || 0);
    form.setValue("total_price", Number(total.toFixed(2)));
  }, [initialQty, unitPrice, form]);

  const onSubmit = async (data: CreateDofLoteFormData) => {
    if (dofCheck?.exists) {
      toast.error("Este número de DOF já está cadastrado.");
      return;
    }

    if (stockDistribution.length > 0 && !isDistributionValid) {
      toast.error("A distribuição de estoque não é válida em relação ao volume do DOF.");
      return;
    }

    try {
      await createMutation.mutateAsync({
        ...data,
        stockDistribution: stockDistribution.length > 0 ? stockDistribution : undefined,
      } as any);

      toast.success("Carga DOF registrada com sucesso!");
      onOpenChange(false);
      form.reset();
      setStockDistribution([]);
      queryClient.invalidateQueries({ queryKey: ["dof-lotes"] });
    } catch (error: any) {
      console.error("Erro ao criar DOF:", error);
      toast.error(error.message || "Erro ao registrar carga DOF. Tente novamente.");
    }
  };

  const nextTab = (current: string) => {
    if (current === "infogerais") setActiveTab("documentos");
    else if (current === "documentos") setActiveTab("distribuicao");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <Plus className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl">Registrar Nova Carga DOF</DialogTitle>
              <DialogDescription>
                Cadastre a entrada de um novo Documento de Origem Florestal e vincule ao estoque.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="p-6 flex-1 overflow-hidden">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                <TabsList className="grid grid-cols-3 w-full mb-6">
                  <TabsTrigger value="infogerais" className="flex gap-2">
                    <Info className="h-4 w-4" /> Informações Gerais
                  </TabsTrigger>
                  <TabsTrigger value="documentos" className="flex gap-2">
                    <FileText className="h-4 w-4" /> Documentos (PDF)
                  </TabsTrigger>
                  <TabsTrigger value="distribuicao" className="flex gap-2">
                    <Boxes className="h-4 w-4" /> Distribuição de Estoque
                  </TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-hidden">
                  <ScrollArea className="h-full pr-4 custom-scrollbar">
                  <TabsContent value="infogerais" className="space-y-6 mt-0 pb-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="dof_number"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-semibold text-sm">Número do DOF</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    placeholder="Ex: 12345/2024" 
                                    {...field} 
                                    className={dofCheck?.exists ? "border-destructive pr-10" : ""}
                                  />
                                  {dofCheck?.exists && (
                                    <AlertCircle className="h-4 w-4 text-destructive absolute right-3 top-3" />
                                  )}
                                </div>
                              </FormControl>
                              {dofCheck?.exists && (
                                <p className="text-[11px] font-medium text-destructive mt-1">Este DOF já existe no sistema</p>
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
                              <FormLabel className="font-semibold text-sm">Cor do Lote</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecione uma cor" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {COLOR_TAGS.map((tag) => (
                                    <SelectItem key={tag.value} value={tag.value}>
                                      <div className="flex items-center gap-2">
                                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: tag.color }} />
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                              control={form.control}
                              name="species_id"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="font-semibold text-sm">Espécie (Madeira)</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Selecione a espécie" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {species.map((s) => {
                                        const count = productCounts?.get(s.id) || 0;
                                        return (
                                          <SelectItem key={s.id} value={s.id}>
                                            <div className="flex items-center justify-between w-full gap-4">
                                              <div className="flex flex-col">
                                                <span className="uppercase font-medium text-xs">{s.nome_popular || "Sem nome"}</span>
                                                {s.nome_cientifico && (
                                                  <span className="text-muted-foreground text-[10px] italic">
                                                    {s.nome_cientifico}
                                                  </span>
                                                )}
                                              </div>
                                              <Badge variant="secondary" className="text-[9px] h-4 px-1 leading-none shrink-0">
                                                {count} {count === 1 ? 'prod' : 'prods'}
                                              </Badge>
                                            </div>
                                          </SelectItem>
                                        );
                                      })}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormItem>
                              <FormLabel className="font-semibold text-sm">Nome Científico</FormLabel>
                              <FormControl>
                                <Input 
                                  readOnly 
                                  className="bg-muted italic text-muted-foreground"
                                  value={species.find(s => s.id === speciesId)?.nome_cientifico || "Selecione uma espécie"}
                                />
                              </FormControl>
                              <FormDescription className="text-[10px]">
                                Carregado automaticamente após selecionar a espécie
                              </FormDescription>
                            </FormItem>
                        </div>

                        <FormField
                          control={form.control}
                          name="product_processing_type"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-semibold text-sm">Tipo de Processamento</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecione o tipo" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="madeira_serrada">Madeira Serrada</SelectItem>
                                  <SelectItem value="madeira_beneficiada">Madeira Beneficiada</SelectItem>
                                  <SelectItem value="produto_acabado">Produto Acabado</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="supplier_id"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-semibold text-sm">Fornecedor (Opcional)</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecione o fornecedor" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {suppliers.map((s) => (
                                    <SelectItem key={s.id} value={s.id}>{s.name || "Sem nome"}</SelectItem>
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
                            name="initial_quantity"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="font-semibold text-sm">Volume (m³)</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    step="0.0001" 
                                    {...field} 
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="entry_date"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="font-semibold text-sm">Data de Entrada</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="date" 
                                    value={field.value instanceof Date ? field.value.toISOString().split('T')[0] : field.value} 
                                    onChange={(e) => field.onChange(new Date(e.target.value))}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-muted/30 p-4 rounded-lg border border-border/50">
                        <FormField
                          control={form.control}
                          name="unit_price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-semibold text-sm">Preço por m³ (R$)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  step="0.01" 
                                  {...field} 
                                  onChange={(e) => field.onChange(Number(e.target.value))}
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
                              <FormLabel className="font-semibold text-sm">Preço Total (R$)</FormLabel>
                              <FormControl>
                                <Input type="number" step="0.01" {...field} readOnly className="bg-muted font-bold" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button type="button" onClick={() => nextTab("infogerais")} className="h-10 px-6 gap-2 bg-blue-600 hover:bg-blue-700">
                          Próximo: Documentos <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="documentos" className="space-y-6 mt-0 pb-6">
                      <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800">
                        <Info className="h-4 w-4 !text-blue-600" />
                        <AlertTitle>Upload de Documentos</AlertTitle>
                        <AlertDescription className="text-xs">
                          Anexe os PDFs originais para garantir a rastreabilidade da carga. O sistema aceita .pdf, .jpg e .png.
                        </AlertDescription>
                      </Alert>

                      <div className="space-y-6 max-w-2xl px-1">
                        <FormField
                          control={form.control}
                          name="dof_file_url"
                          render={({ field }) => (
                            <FormItem>
                              <DofFileUploadInline
                                label="Arquivo DOF"
                                fileType="dof"
                                required
                                tempDofNumber={dofNumber}
                                onFileUploaded={(url) => form.setValue("dof_file_url", url)}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="nota_fiscal_url"
                          render={({ field }) => (
                            <FormItem>
                              <DofFileUploadInline
                                label="Nota Fiscal (NF)"
                                fileType="nota_fiscal"
                                required
                                tempDofNumber={dofNumber}
                                onFileUploaded={(url) => form.setValue("nota_fiscal_url", url)}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="romaneio_url"
                          render={({ field }) => (
                            <FormItem>
                              <DofFileUploadInline
                                label="Romaneio / Packing List"
                                fileType="romaneio"
                                required
                                tempDofNumber={dofNumber}
                                onFileUploaded={(url) => form.setValue("romaneio_url", url)}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="flex justify-between">
                        <Button type="button" variant="outline" onClick={() => setActiveTab("infogerais")}>
                          Voltar
                        </Button>
                        <Button type="button" onClick={() => nextTab("documentos")} className="h-10 px-6 gap-2 bg-blue-600 hover:bg-blue-700">
                          Próximo: Distribuição <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="distribuicao" className="space-y-6 mt-0 pb-6">
                      <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg flex gap-3 text-amber-800">
                        <Boxes className="h-5 w-5 shrink-0 text-amber-600" />
                        <div className="space-y-1">
                          <p className="text-sm font-semibold">Vínculo com Estoque Físico</p>
                          <p className="text-xs opacity-90">
                            Selecione os produtos do catálogo que compõem esta carga. O volume total dos produtos deve ser compatível com o volume do DOF informado.
                          </p>
                        </div>
                      </div>

                      <StockDistributionSection
                        companyId={companyId}
                        maxVolume={initialQty || 0}
                        madeiraId={speciesId}
                        onDistributionChange={setStockDistribution}
                        onValidationChange={setIsDistributionValid}
                      />

                      <div className="flex justify-between">
                        <Button type="button" variant="outline" onClick={() => setActiveTab("documentos")}>
                          Voltar
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={createMutation.isPending}
                          className="h-10 px-8 gap-2 bg-green-600 hover:bg-green-700 text-white font-bold"
                        >
                          {createMutation.isPending ? (
                            <> <Loader2 className="h-4 w-4 animate-spin" /> Salvando... </>
                          ) : (
                            <> <CheckCircle2 className="h-4 w-4" /> Finalizar e Registrar Carga </>
                          )}
                        </Button>
                      </div>
                    </TabsContent>
                  </ScrollArea>
                </div>
              </Tabs>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
