import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, PackageCheck, PhoneCall, Plus, ShieldCheck, Truck } from 'lucide-react';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Separator } from '@/core/ui/library/separator';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/core/ui/library/sheet';
import { Textarea } from '@/core/ui/library/textarea';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCatalogItems } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems';
import { getCatalogStockQuantity } from '@/modules/operacional/catalogo/nicho/madereira/utils/productOperationalGuards';
import { useFulfillmentRequirementDetails } from '../hooks/useMoveisFulfillment';
import type { AllocationUpdate, FulfillmentRequirement, FulfillmentStatus, RequirementUpdate } from '../types';
import { getManualStatusUpdate, getStockRequirementValidationError, isManualStatusAllowed } from '../utils/fulfillment';

interface Mutations {
  updateRequirement: { mutateAsync: (payload: RequirementUpdate) => Promise<unknown>; isPending: boolean };
  updateAllocation: { mutateAsync: (payload: AllocationUpdate) => Promise<unknown>; isPending: boolean };
  recordFollowUp: { mutateAsync: (payload: { requirementId: string; notes: string }) => Promise<unknown>; isPending: boolean };
  recordReceipt: { mutateAsync: (payload: { allocationId: string; quantity: number; document?: string }) => Promise<unknown>; isPending: boolean };
  inspectRequirement: { mutateAsync: (payload: { requirementId: string; approved: boolean; notes: string }) => Promise<unknown>; isPending: boolean };
  completeInternalRequirement: { mutateAsync: (requirementId: string) => Promise<unknown>; isPending: boolean };
  updatePlanPromisedDate: { mutateAsync: (payload: { planId: string; promisedDate: string }) => Promise<unknown>; isPending: boolean };
  authorizePartialDelivery: { mutateAsync: (payload: { orderId: string; reason: string }) => Promise<unknown>; isPending: boolean };
}

interface Props {
  requirement: FulfillmentRequirement | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdmin: boolean;
  mutations: Mutations;
}

const STATUS_OPTIONS: Array<{ value: FulfillmentStatus; label: string }> = [
  { value: 'pending', label: 'Pendente' },
  { value: 'waiting_stock', label: 'Aguardando estoque' },
  { value: 'quoted', label: 'Em cotação' },
  { value: 'ordered', label: 'Pedido ao fornecedor' },
  { value: 'in_production', label: 'Em produção' },
  { value: 'partially_received', label: 'Recebido parcialmente' },
  { value: 'received', label: 'Recebido' },
  { value: 'inspection_pending', label: 'Aguardando inspeção' },
  { value: 'ready', label: 'Pronto' },
  { value: 'blocked', label: 'Bloqueado' },
  { value: 'cancelled', label: 'Cancelado' },
];

export function RequirementDetailSheet({ requirement, open, onOpenChange, isAdmin, mutations }: Props) {
  const { toast } = useToast();
  const details = useFulfillmentRequirementDetails(requirement?.id || null, requirement?.hubCompanyId || '');
  const catalog = useCatalogItems(requirement?.hubCompanyId || null, { pageSize: 1000, onlyOperational: true });
  const [status, setStatus] = useState<FulfillmentStatus>('pending');
  const [planPromisedDate, setPlanPromisedDate] = useState('');
  const [promisedDate, setPromisedDate] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [nextFollowUp, setNextFollowUp] = useState('');
  const [notes, setNotes] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [partialReason, setPartialReason] = useState('');
  const [receipt, setReceipt] = useState<Record<string, string>>({});
  const [receiptDocument, setReceiptDocument] = useState<Record<string, string>>({});
  const [allocationEta, setAllocationEta] = useState<Record<string, string>>({});
  const [supplierId, setSupplierId] = useState('');
  const [allocationQuantity, setAllocationQuantity] = useState('');
  const [allocationCost, setAllocationCost] = useState('');
  const [newAllocationEta, setNewAllocationEta] = useState('');
  const [purchaseOrderId, setPurchaseOrderId] = useState('');
  const [newRequirementDescription, setNewRequirementDescription] = useState('');
  const [newRequirementType, setNewRequirementType] = useState<FulfillmentRequirement['requirementType']>('supplier_order');
  const [newRequirementQuantity, setNewRequirementQuantity] = useState('');
  const [newRequirementCatalogItemId, setNewRequirementCatalogItemId] = useState('');

  useEffect(() => {
    if (!requirement) return;
    setStatus(requirement.status);
    setPlanPromisedDate(requirement.customerPromisedDate?.slice(0, 10) || '');
    setPromisedDate(requirement.promisedDate?.slice(0, 10) || '');
    setExpectedDate(requirement.expectedDate?.slice(0, 10) || '');
    setNextFollowUp(requirement.nextFollowUpAt?.slice(0, 10) || '');
    setNotes(requirement.notes || '');
    setFollowUp('');
    setInspectionNotes('');
    setPartialReason('');
    setReceipt({});
    setReceiptDocument({});
    setAllocationEta({});
    setSupplierId('');
    setAllocationQuantity('');
    setAllocationCost('');
    setNewAllocationEta('');
    setPurchaseOrderId('');
    setNewRequirementDescription('');
    setNewRequirementType('supplier_order');
    setNewRequirementQuantity('');
    setNewRequirementCatalogItemId('');
  }, [requirement]);

  const isSaving = mutations.updateRequirement.isPending
    || mutations.updateAllocation.isPending
    || mutations.recordFollowUp.isPending
    || mutations.recordReceipt.isPending
    || mutations.inspectRequirement.isPending
    || mutations.completeInternalRequirement.isPending
    || mutations.updatePlanPromisedDate.isPending
    || mutations.authorizePartialDelivery.isPending;

  const statusOptions = useMemo(
    () => STATUS_OPTIONS.filter((option) => isManualStatusAllowed(requirement?.requirementType || 'stock', option.value)),
    [requirement?.requirementType],
  );
  const catalogProducts = useMemo(
    () => ((catalog.data?.items || []) as Record<string, unknown>[])
      .filter((item) => Boolean(item.id) && getCatalogStockQuantity(item) > 0),
    [catalog.data?.items],
  );
  const selectedCatalogProduct = useMemo(
    () => catalogProducts.find((item) => String(item.id) === newRequirementCatalogItemId),
    [catalogProducts, newRequirementCatalogItemId],
  );
  const stockValidationError = getStockRequirementValidationError(
    newRequirementType,
    newRequirementCatalogItemId,
    Number(newRequirementQuantity),
    selectedCatalogProduct ? getCatalogStockQuantity(selectedCatalogProduct) : 0,
  );

  if (!requirement) return null;

  async function run(action: () => Promise<unknown>, successMessage: string) {
    try {
      await action();
      toast({ title: successMessage });
    } catch (error) {
      toast({
        title: 'Não foi possível concluir',
        description: error instanceof Error ? error.message : 'Tente novamente.',
        variant: 'destructive',
      });
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-2xl">
        <SheetHeader className="border-b p-6">
          <SheetTitle>{requirement.orderNumber} · {requirement.itemDescription}</SheetTitle>
          <SheetDescription>{requirement.customerName} · acompanhamento e auditoria da necessidade</SheetDescription>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-110px)]">
          <div className="space-y-6 p-6">
            <section className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={isManualStatusAllowed(requirement.requirementType, status) ? status : undefined}
                  onValueChange={(value) => setStatus(value as FulfillmentStatus)}
                >
                  <SelectTrigger><SelectValue placeholder={`Estado automático: ${STATUS_OPTIONS.find((item) => item.value === status)?.label || status}`} /></SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {!isManualStatusAllowed(requirement.requirementType, status) && (
                  <p className="text-xs text-muted-foreground">Este estado é atualizado automaticamente pelo fluxo operacional.</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Prazo operacional da necessidade</Label>
                <Input type="date" value={promisedDate} onChange={(event) => setPromisedDate(event.target.value)} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Data prometida do pedido ao cliente</Label>
                <div className="flex gap-2">
                  <Input type="date" value={planPromisedDate} onChange={(event) => setPlanPromisedDate(event.target.value)} />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!requirement.planId || !planPromisedDate || isSaving}
                    onClick={() => run(
                      () => mutations.updatePlanPromisedDate.mutateAsync({ planId: requirement.planId, promisedDate: planPromisedDate }),
                      'Data prometida do pedido atualizada',
                    )}
                  >Salvar data</Button>
                </div>
                <p className="text-xs text-muted-foreground">Compromisso comercial do pedido; não altera os prazos operacionais de cada necessidade.</p>
              </div>
              <div className="space-y-2">
                <Label>Previsão da necessidade</Label>
                <Input type="date" value={expectedDate} onChange={(event) => setExpectedDate(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Próximo acompanhamento</Label>
                <Input type="date" value={nextFollowUp} onChange={(event) => setNextFollowUp(event.target.value)} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Observações</Label>
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
              </div>
              <Button
                className="md:col-span-2"
                disabled={isSaving}
                onClick={() => run(() => mutations.updateRequirement.mutateAsync({
                  id: requirement.id,
                  order_item_id: requirement.orderItemId || '',
                  requirement_type: requirement.requirementType,
                  description: requirement.itemDescription,
                  quantity_required: requirement.quantityRequired,
                  responsible_user_id: requirement.ownerId,
                  status: getManualStatusUpdate(requirement.requirementType, status),
                  promised_date: promisedDate || null,
                  required_date: expectedDate || null,
                  next_follow_up_at: nextFollowUp || null,
                  notes: notes || null,
                }), 'Necessidade atualizada')}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" /> Salvar atualização
              </Button>
              {requirement.requirementType === 'internal_production' && requirement.status !== 'ready' && requirement.status !== 'cancelled' && (
                <Button
                  type="button"
                  variant="secondary"
                  className="md:col-span-2"
                  disabled={isSaving}
                  onClick={() => run(
                    () => mutations.completeInternalRequirement.mutateAsync(requirement.id),
                    'Produção interna concluída',
                  )}
                ><PackageCheck className="mr-2 h-4 w-4" /> Concluir produção interna</Button>
              )}
            </section>

            <Separator />

            <section className="space-y-3">
              <div className="flex items-center gap-2 font-semibold"><Plus className="h-4 w-4" /> Nova necessidade deste item</div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2"><Label>Componente / descrição</Label><Input placeholder="Ex.: pé de ferro, tampo, tecido..." value={newRequirementDescription} onChange={(event) => setNewRequirementDescription(event.target.value)} /></div>
                <div className="space-y-2"><Label>Origem</Label><Select value={newRequirementType} onValueChange={(value) => { setNewRequirementType(value as FulfillmentRequirement['requirementType']); if (value !== 'stock') setNewRequirementCatalogItemId(''); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="stock">Pronta entrega</SelectItem><SelectItem value="internal_production">Produção interna</SelectItem><SelectItem value="supplier_order">Fornecedor</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label>Quantidade</Label><Input type="number" min="0.001" step="0.001" value={newRequirementQuantity} onChange={(event) => setNewRequirementQuantity(event.target.value)} /></div>
                {newRequirementType === 'stock' && (
                  <div className="space-y-2 sm:col-span-2">
                    <Label>Produto do catálogo para reserva</Label>
                    <Select
                      value={newRequirementCatalogItemId}
                      onValueChange={(value) => {
                        setNewRequirementCatalogItemId(value);
                        const product = catalogProducts.find((item) => String(item.id) === value);
                        if (product) setNewRequirementDescription(String(product.name || ''));
                      }}
                    >
                      <SelectTrigger><SelectValue placeholder={catalog.isLoading ? 'Carregando catálogo...' : 'Selecione um produto com saldo'} /></SelectTrigger>
                      <SelectContent>
                        {catalogProducts.map((product) => (
                          <SelectItem key={String(product.id)} value={String(product.id)}>
                            {String(product.name || product.sku || 'Produto')} · saldo {getCatalogStockQuantity(product)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {stockValidationError && <p className="text-xs text-destructive">{stockValidationError}</p>}
                    {!catalog.isLoading && catalogProducts.length === 0 && <p className="text-xs text-muted-foreground">Nenhum produto operacional com saldo disponível.</p>}
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                disabled={!requirement.orderItemId || !newRequirementDescription.trim() || !Number(newRequirementQuantity) || Boolean(stockValidationError) || isSaving}
                onClick={() => run(() => mutations.updateRequirement.mutateAsync({
                  order_item_id: requirement.orderItemId || '',
                  requirement_type: newRequirementType,
                  description: newRequirementDescription.trim(),
                  quantity_required: Number(newRequirementQuantity),
                  responsible_user_id: requirement.ownerId,
                  status: 'pending',
                  promised_date: promisedDate || null,
                  required_date: expectedDate || null,
                  next_follow_up_at: nextFollowUp || null,
                  notes: null,
                  catalog_item_id: newRequirementType === 'stock' ? newRequirementCatalogItemId : null,
                }), 'Necessidade adicionada').then(() => {
                  setNewRequirementDescription('');
                  setNewRequirementQuantity('');
                  setNewRequirementCatalogItemId('');
                })}
              ><Plus className="mr-2 h-4 w-4" /> Adicionar necessidade</Button>
            </section>

            <Separator />

            <section className="space-y-3">
              <div className="flex items-center gap-2 font-semibold"><PhoneCall className="h-4 w-4" /> Acompanhamento diário</div>
              <Textarea placeholder="Registre o contato com fornecedor, produção ou estoque..." value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
              <Button
                variant="outline"
                disabled={!followUp.trim() || isSaving}
                onClick={() => run(
                  () => mutations.recordFollowUp.mutateAsync({ requirementId: requirement.id, notes: followUp.trim() }),
                  'Acompanhamento registrado',
                ).then(() => setFollowUp(''))}
              >Registrar contato</Button>
            </section>

            <Separator />

            <section className="space-y-3">
              <div className="flex items-center gap-2 font-semibold"><Truck className="h-4 w-4" /> Fornecedores e recebimento</div>
              {requirement.requirementType === 'supplier_order' && (
                <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
                  <p className="text-sm font-medium">Alocar fornecedor</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Fornecedor</Label>
                      <Select value={supplierId} onValueChange={setSupplierId}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>{details.suppliers.data?.map((supplier) => <SelectItem key={supplier.id} value={supplier.id}>{supplier.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>Quantidade</Label><Input type="number" min="0.001" step="0.001" value={allocationQuantity} onChange={(event) => setAllocationQuantity(event.target.value)} /></div>
                    <div className="space-y-2"><Label>Custo unitário</Label><Input type="number" min="0" step="0.01" value={allocationCost} onChange={(event) => setAllocationCost(event.target.value)} /></div>
                    <div className="space-y-2"><Label>Previsão</Label><Input type="date" value={newAllocationEta} onChange={(event) => setNewAllocationEta(event.target.value)} /></div>
                    <div className="space-y-2"><Label>ID do pedido de compra (opcional)</Label><Input value={purchaseOrderId} onChange={(event) => setPurchaseOrderId(event.target.value)} /></div>
                  </div>
                  <Button
                    disabled={!supplierId || !Number(allocationQuantity) || isSaving}
                    onClick={() => run(() => mutations.updateAllocation.mutateAsync({
                      requirement_id: requirement.id,
                      supplier_id: supplierId,
                      purchase_order_id: purchaseOrderId || null,
                      purchase_order_item_id: null,
                      quantity_allocated: Number(allocationQuantity),
                      unit_cost: allocationCost ? Number(allocationCost) : null,
                      expected_date: newAllocationEta || null,
                      status: 'pending',
                    }), 'Fornecedor alocado').then(() => {
                      setSupplierId('');
                      setAllocationQuantity('');
                      setAllocationCost('');
                      setNewAllocationEta('');
                      setPurchaseOrderId('');
                    })}
                  ><Plus className="mr-2 h-4 w-4" /> Alocar fornecedor</Button>
                </div>
              )}
              {details.allocations.isLoading && <p className="text-sm text-muted-foreground">Carregando alocações...</p>}
              {!details.allocations.isLoading && details.allocations.data?.length === 0 && (
                <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">Nenhum fornecedor alocado.</p>
              )}
              {details.allocations.data?.map((allocation) => (
                <div key={allocation.id} className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-medium">{allocation.supplierName}</p><p className="text-xs text-muted-foreground">Recebido {allocation.quantityReceived} de {allocation.quantityAllocated}</p></div>
                    <Badge variant="outline">{allocation.status}</Badge>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
                    <div className="space-y-1.5">
                      <Label htmlFor={`receipt-quantity-${allocation.id}`}>Quantidade recebida</Label>
                      <Input
                        id={`receipt-quantity-${allocation.id}`}
                        type="number"
                        min="0.001"
                        step="0.001"
                        value={receipt[allocation.id] || ''}
                        onChange={(event) => setReceipt((current) => ({ ...current, [allocation.id]: event.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`receipt-document-${allocation.id}`}>Documento / referência (opcional)</Label>
                      <Input
                        id={`receipt-document-${allocation.id}`}
                        placeholder="NF, recibo ou referência"
                        value={receiptDocument[allocation.id] || ''}
                        onChange={(event) => setReceiptDocument((current) => ({ ...current, [allocation.id]: event.target.value }))}
                      />
                    </div>
                    <Button
                      className="self-end"
                      variant="secondary"
                      disabled={!Number(receipt[allocation.id]) || isSaving}
                      onClick={() => run(
                        () => mutations.recordReceipt.mutateAsync({
                          allocationId: allocation.id,
                          quantity: Number(receipt[allocation.id]),
                          document: receiptDocument[allocation.id]?.trim() || undefined,
                        }),
                        'Recebimento registrado',
                      ).then(() => {
                        setReceipt((current) => ({ ...current, [allocation.id]: '' }));
                        setReceiptDocument((current) => ({ ...current, [allocation.id]: '' }));
                      })}
                    >Receber</Button>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={allocationEta[allocation.id] ?? allocation.expectedDate?.slice(0, 10) ?? ''}
                      onChange={(event) => setAllocationEta((current) => ({ ...current, [allocation.id]: event.target.value }))}
                    />
                    <Button
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => run(() => mutations.updateAllocation.mutateAsync({
                        id: allocation.id,
                        requirement_id: requirement.id,
                        supplier_id: allocation.supplierId,
                        purchase_order_id: allocation.purchaseOrderId,
                        purchase_order_item_id: allocation.purchaseOrderItemId,
                        quantity_allocated: allocation.quantityAllocated,
                        unit_cost: allocation.unitCost,
                        expected_date: allocationEta[allocation.id] ?? allocation.expectedDate,
                      }), 'Previsão do fornecedor atualizada')}
                    >Salvar previsão</Button>
                  </div>
                </div>
              ))}
            </section>

            <Separator />

            {requirement.requirementType === 'supplier_order' && (
              <>
                <section className="space-y-3">
                  <div className="flex items-center gap-2 font-semibold"><ClipboardCheck className="h-4 w-4" /> Inspeção obrigatória</div>
                  <Textarea placeholder="Resultado da conferência (anexo opcional poderá ser vinculado ao evento)" value={inspectionNotes} onChange={(event) => setInspectionNotes(event.target.value)} />
                  <div className="flex gap-2">
                    <Button
                      disabled={isSaving}
                      onClick={() => run(() => mutations.inspectRequirement.mutateAsync({ requirementId: requirement.id, approved: true, notes: inspectionNotes }), 'Inspeção aprovada')}
                    ><PackageCheck className="mr-2 h-4 w-4" /> Aprovar</Button>
                    <Button
                      variant="destructive"
                      disabled={isSaving}
                      onClick={() => run(() => mutations.inspectRequirement.mutateAsync({ requirementId: requirement.id, approved: false, notes: inspectionNotes }), 'Reprovação registrada')}
                    >Reprovar</Button>
                  </div>
                </section>

                <Separator />
              </>
            )}

            <section className="space-y-3">
              <div className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" /> Entrega parcial</div>
              {isAdmin ? (
                <>
                  <Textarea placeholder="Motivo obrigatório para autorizar a entrega parcial" value={partialReason} onChange={(event) => setPartialReason(event.target.value)} />
                  <Button
                    variant="outline"
                    disabled={!partialReason.trim() || isSaving}
                    onClick={() => run(() => mutations.authorizePartialDelivery.mutateAsync({ orderId: requirement.orderId, reason: partialReason.trim() }), 'Entrega parcial autorizada')}
                  >Autorizar como administrador</Button>
                </>
              ) : (
                <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">Somente admin ou superadmin pode autorizar entrega parcial.</p>
              )}
            </section>

            <Separator />

            <section className="space-y-3">
              <h3 className="font-semibold">Timeline auditável</h3>
              {details.events.isLoading && <p className="text-sm text-muted-foreground">Carregando histórico...</p>}
              {details.events.data?.map((event) => (
                <div key={event.id} className="border-l-2 border-primary/30 pl-4">
                  <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium">{event.eventType.replaceAll('_', ' ')}</p><time className="text-xs text-muted-foreground">{new Date(event.createdAt).toLocaleString('pt-BR')}</time></div>
                  {event.notes && <p className="mt-1 text-sm text-muted-foreground">{event.notes}</p>}
                  {event.createdByName && <p className="mt-1 text-xs text-muted-foreground">por {event.createdByName}</p>}
                </div>
              ))}
              {!details.events.isLoading && details.events.data?.length === 0 && <p className="text-sm text-muted-foreground">Nenhum evento registrado.</p>}
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
