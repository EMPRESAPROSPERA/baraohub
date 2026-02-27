
import React, { useMemo, useState } from 'react';

import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/core/ui/library/table";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
    ArrowDown, 
    ArrowUp, 
    CheckCircle2, 
    Download, 
    Lock,
    Search
} from "lucide-react";
import { Input } from "@/core/ui/library/input";
import { cn } from "@/core/ui/utils";
import { useInventoryDivergence } from "../hooks/useInventoryDivergence";
import { useInventoryAdjustment } from "../hooks/useInventoryAdjustment";
import { useInventoryCycles } from "../hooks/useInventoryCycles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { toast } from "sonner";

interface InventoryDivergenceReportProps {
    companyId: string;
    cycleId: string;
    readOnly?: boolean;
}

type FilterType = 'all' | 'divergent' | 'surplus' | 'missing';

export const InventoryDivergenceReport: React.FC<InventoryDivergenceReportProps> = ({ 
    companyId, 
    cycleId,
    readOnly = false
}) => {
    const { items, isLoading, exportToCSV } = useInventoryDivergence(companyId, cycleId);
    const { applyAdjustment, ignoreItem } = useInventoryAdjustment(companyId);
    const { closeCycle } = useInventoryCycles(companyId);

    const [filter, setFilter] = useState<FilterType>('all');
    const [search, setSearch] = useState('');

    // Modal State
    const [selectedItem, setSelectedItem] = useState<unknown>(null);
    const [actionType, setActionType] = useState<'adjust' | 'ignore' | null>(null);
    const [reason, setReason] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleActionClick = (item: unknown, type: 'adjust' | 'ignore') => {
        setSelectedItem(item);
        setActionType(type);
        setReason('');
        setIsModalOpen(true);
    };

    const handleConfirmAction = () => {
        if (!selectedItem || !actionType) return;
        if (reason.length < 5) {
            toast.error("Por favor, forneça uma justificativa válida (mínimo 5 caracteres).");
            return;
        }

        const diff = (selectedItem.counted_quantity || 0) - (selectedItem.expected_quantity || 0);

        if (actionType === 'adjust') {
            applyAdjustment.mutate({
                itemId: selectedItem.id,
                quantity: diff,
                reason: reason
            }, {
                onSuccess: () => setIsModalOpen(false)
            });
        } else {
            ignoreItem.mutate({
                itemId: selectedItem.id,
                reason: reason
            }, {
                onSuccess: () => setIsModalOpen(false)
            });
        }
    };

    const filteredItems = useMemo(() => {
        return items.filter(item => {
            const expected = item.expected_quantity || 0;
            const counted = item.counted_quantity || 0;
            const diff = counted - expected;
            
            // Text Search
            const matchesSearch = 
                item.product?.name?.toLowerCase().includes(search.toLowerCase()) || 
                item.product?.sku?.toLowerCase().includes(search.toLowerCase());

            if (!matchesSearch) return false;

            // Type Filter
            if (filter === 'all') return true;
            if (filter === 'divergent') return diff !== 0;
            if (filter === 'surplus') return diff > 0;
            if (filter === 'missing') return diff < 0;
            
            return true;
        });
    }, [items, filter, search]);

    const stats = useMemo(() => {
        const total = items.length;
        const divergent = items.filter(i => (i.counted_quantity || 0) - (i.expected_quantity || 0) !== 0).length;
        const accuracy = total > 0 ? ((total - divergent) / total) * 100 : 0;
        
        const adjusted = items.filter(i => i.status === 'adjusted').length;
        const ignored = items.filter(i => i.status === 'ignored').length;
        const pending = items.filter(i => i.status === 'pending' && ((i.counted_quantity || 0) - (i.expected_quantity || 0) !== 0)).length;

        return { total, divergent, accuracy, adjusted, ignored, pending };
    }, [items]);

    const pendingItemsCount = stats.pending;

    const handleCloseCycle = () => {
        if (pendingItemsCount > 0) {
            toast.error("Existem itens pendentes de análise. Trate todas as divergências antes de fechar.");
            return;
        }
        if (confirm("Tem certeza que deseja fechar este inventário? Esta ação é irreversível e atualizará o histórico.")) {
            closeCycle.mutate({ cycleId });
        }
    };

    if (isLoading) {
        return <div className="p-8 text-center text-muted-foreground">Carregando relatório...</div>;
    }

    return (
        <div className="flex flex-col h-full bg-background animate-in fade-in duration-300">
            {/* Header / Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 p-4 border-b items-center justify-between bg-muted/10">
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative w-full md:w-64">
                         <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                         <Input 
                            placeholder="Buscar produto..." 
                            className="pl-9 h-9" 
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    
                    <div className="flex bg-muted rounded-md p-1">
                        <Button 
                            variant={filter === 'all' ? 'secondary' : 'ghost'} 
                            size="sm" 
                            className="h-7 text-xs"
                            onClick={() => setFilter('all')}
                        >
                            Todos
                        </Button>
                        <Button 
                            variant={filter === 'divergent' ? 'secondary' : 'ghost'} 
                            size="sm" 
                            className="h-7 text-xs"
                            onClick={() => setFilter('divergent')}
                        >
                            Divergentes
                        </Button>
                        <Button 
                            variant={filter === 'missing' ? 'secondary' : 'ghost'} 
                            size="sm" 
                            className="h-7 text-xs text-destructive"
                            onClick={() => setFilter('missing')}
                        >
                            Faltas
                        </Button>
                         <Button 
                            variant={filter === 'surplus' ? 'secondary' : 'ghost'} 
                            size="sm" 
                            className="h-7 text-xs text-amber-600"
                            onClick={() => setFilter('surplus')}
                        >
                            Sobras
                        </Button>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                     <div className="text-sm text-muted-foreground hidden md:block">
                        Acuracidade: <span className="font-semibold text-foreground">{stats.accuracy.toFixed(1)}%</span>
                        <span className="mx-2 text-border">|</span>
                        Pendentes: <span className={cn("font-bold", pendingItemsCount > 0 ? "text-amber-600" : "text-emerald-600")}>{pendingItemsCount}</span>
                    </div>
                    <Button variant="outline" size="sm" onClick={exportToCSV}>
                        <Download className="mr-2 h-4 w-4" />
                        Exportar CSV
                    </Button>
                    {!readOnly && (
                        <Button 
                            size="sm" 
                            variant={pendingItemsCount === 0 ? "default" : "secondary"}
                            className={cn(pendingItemsCount === 0 ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "opacity-50 cursor-not-allowed")}
                            onClick={handleCloseCycle}
                            disabled={pendingItemsCount > 0 || closeCycle.isPending}
                        >
                            {closeCycle.isPending ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" /> : <Lock className="mr-2 h-4 w-4" />}
                            Fechar Inventário
                        </Button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto p-4">
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="w-[300px]">Produto</TableHead>
                                <TableHead>SKU</TableHead>
                                <TableHead className="text-right">Saldo Esperado</TableHead>
                                <TableHead className="text-right">Contagem</TableHead>
                                <TableHead className="text-right">Divergência</TableHead>
                                <TableHead className="text-right">%</TableHead>
                                <TableHead className="w-[100px] text-center">Status</TableHead>
                                {!readOnly && <TableHead className="w-[180px] text-right">Ação</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredItems.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="h-24 text-center">
                                        Nenhum item encontrado.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredItems.map((item) => {
                                    const expected = item.expected_quantity || 0;
                                    const counted = item.counted_quantity || 0;
                                    const diff = counted - expected;
                                    const diffPercent = expected !== 0 ? (diff / expected) * 100 : 0;
                                    
                                    // Row Styling
                                    let rowClass = "";
                                    let statusIcon = <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
                                    let statusText = "OK";
                                    let diffClass = "text-muted-foreground";

                                    if (diff < 0) {
                                        rowClass = "bg-red-50/50 dark:bg-red-950/10 hover:bg-red-50 dark:hover:bg-red-950/20";
                                        statusIcon = <ArrowDown className="h-4 w-4 text-red-500" />;
                                        statusText = "Falta";
                                        diffClass = "font-bold text-red-600 dark:text-red-400";
                                    } else if (diff > 0) {
                                        rowClass = "bg-amber-50/50 dark:bg-amber-950/10 hover:bg-amber-50 dark:hover:bg-amber-950/20";
                                        statusIcon = <ArrowUp className="h-4 w-4 text-amber-500" />;
                                        statusText = "Sobra";
                                        diffClass = "font-bold text-amber-600 dark:text-amber-400";
                                    }

                                    return (
                                        <TableRow key={item.id} className={rowClass}>
                                            <TableCell className="font-medium">{item.product?.name}</TableCell>
                                            <TableCell className="text-muted-foreground text-xs">{item.product?.sku}</TableCell>
                                            <TableCell className="text-right font-mono">{expected}</TableCell>
                                            <TableCell className="text-right font-mono font-semibold">{counted}</TableCell>
                                            <TableCell className={cn("text-right font-mono", diffClass)}>
                                                {diff > 0 ? '+' : ''}{diff}
                                            </TableCell>
                                            <TableCell className={cn("text-right text-xs", diffClass)}>
                                                {diffPercent.toFixed(2)}%
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <div className="flex items-center justify-center gap-2" title={statusText}>
                                                    {statusIcon}
                                                </div>
                                            </TableCell>
                                            {!readOnly && (
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-2">
                                                        {item.status === 'pending' && diff !== 0 ? (
                                                            <>
                                                                <Button 
                                                                    size="sm" 
                                                                    variant="outline" 
                                                                    className="h-7 px-2 text-xs border-amber-200 hover:bg-amber-50 text-amber-700"
                                                                    onClick={() => handleActionClick(item, 'ignore')}
                                                                    title="Ignorar Divergência"
                                                                >
                                                                    Ignorar
                                                                </Button>
                                                                <Button 
                                                                    size="sm" 
                                                                    className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                    onClick={() => handleActionClick(item, 'adjust')}
                                                                    title="Aplicar Ajuste de Estoque"
                                                                >
                                                                    Ajustar
                                                                </Button>
                                                            </>
                                                        ) : (
                                                            <div className="h-7 flex items-center justify-end px-2">
                                                                {item.status === 'adjusted' && <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">Ajustado</Badge>}
                                                                {item.status === 'ignored' && <Badge variant="outline" className="text-muted-foreground bg-muted/50">Ignorado</Badge>}
                                                                {diff === 0 && <span className="text-xs text-muted-foreground/50">-</span>}
                                                            </div>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Action Dialog */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {actionType === 'adjust' ? 'Aplicar Ajuste de Estoque' : 'Ignorar Divergência'}
                        </DialogTitle>
                        <DialogDescription>
                            {actionType === 'adjust' 
                                ? `Isso criará uma movimentação de estoque para corrigir o saldo do produto ${selectedItem?.product?.name}.` 
                                : `A divergência será ignorada e o saldo do sistema será mantido. Justifique esta decisão.`}
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4 py-2">
                        {selectedItem && (
                            <div className="text-sm rounded-md bg-muted p-3 space-y-1">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Produto:</span>
                                    <span className="font-medium">{selectedItem.product?.sku} - {selectedItem.product?.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Esperado:</span>
                                    <span>{selectedItem.expected_quantity}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Contado:</span>
                                    <span>{selectedItem.counted_quantity}</span>
                                </div>
                                <div className="flex justify-between border-t border-border/50 pt-1 mt-1">
                                    <span className="text-muted-foreground">Divergência:</span>
                                    <span className={cn("font-bold", (selectedItem.counted_quantity - selectedItem.expected_quantity) !== 0 ? "text-destructive" : "text-emerald-600")}>
                                        {selectedItem.counted_quantity - selectedItem.expected_quantity}
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="reason">Justificativa <span className="text-destructive">*</span></Label>
                            <Textarea 
                                id="reason" 
                                placeholder={actionType === 'adjust' ? "Ex: Quebra identificada no armazém..." : "Ex: Erro de contagem descartado..."}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                        <Button 
                            onClick={handleConfirmAction}
                            className={cn(actionType === 'adjust' ? "bg-emerald-600 hover:bg-emerald-700" : "bg-destructive hover:bg-destructive/90")}
                            disabled={applyAdjustment.isPending || ignoreItem.isPending}
                        >
                            {(applyAdjustment.isPending || ignoreItem.isPending) && (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                            )}
                            Confirmar {actionType === 'adjust' ? 'Ajuste' : 'Ignorar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};
