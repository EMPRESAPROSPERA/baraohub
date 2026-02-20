
import React, { useState } from 'react';
import { useInventoryHistory } from '../hooks/useInventoryHistory';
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
import { Eye, Calendar, User, FileText } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { InventoryDivergenceReport } from './InventoryDivergenceReport';

interface InventoryHistoryListProps {
    companyId: string;
}

export const InventoryHistoryList: React.FC<InventoryHistoryListProps> = ({ companyId }) => {
    const { data: cycles, isLoading } = useInventoryHistory(companyId);
    const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);

    if (isLoading) {
        return <div className="p-8 text-center text-muted-foreground">Carregando histórico...</div>;
    }

    // Helper to format date safely
    const formatDate = (dateString: string) => {
        try {
            return format(new Date(dateString), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: ptBR });
        } catch {
            return dateString;
        }
    };

    return (
        <div className="space-y-4 animate-in fade-in duration-300">
            <div className="rounded-md border bg-slate-50 dark:bg-slate-900/50">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Data de Abertura</TableHead>
                            <TableHead>Data de Fechamento</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {!cycles || cycles.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                    Nenhum inventário fechado encontrado.
                                </TableCell>
                            </TableRow>
                        ) : (
                            cycles.map((cycle) => (
                                <TableRow key={cycle.id} className="hover:bg-muted/50">
                                    <TableCell className="font-medium">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-muted-foreground" />
                                            {formatDate(cycle.opened_at)}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <CheckCircle2Icon className="h-4 w-4 text-emerald-500" />
                                            {formatDate(cycle.closed_at)}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                                            Fechado
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => setSelectedCycleId(cycle.id)}
                                        >
                                            <Eye className="mr-2 h-4 w-4" />
                                            Ver Detalhes
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Details Dialog */}
            <Dialog open={!!selectedCycleId} onOpenChange={(open) => !open && setSelectedCycleId(null)}>
                <DialogContent className="max-w-7xl h-[90vh] flex flex-col p-0">
                    <DialogHeader className="p-6 pb-2">
                        <DialogTitle>Detalhes do Inventário</DialogTitle>
                    </DialogHeader>
                    
                    <div className="flex-1 overflow-hidden">
                        {selectedCycleId && (
                            <InventoryDivergenceReport 
                                companyId={companyId} 
                                cycleId={selectedCycleId} 
                                readOnly={true}
                            />
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

// Helper icon
const CheckCircle2Icon = ({ className }: { className?: string }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
    </svg>
);
