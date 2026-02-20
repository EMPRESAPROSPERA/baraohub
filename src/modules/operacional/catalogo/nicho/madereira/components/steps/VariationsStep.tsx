import React from "react";
import { ProductVariationsManager } from "../ProductVariationsManager";
import { AlertCircle } from "lucide-react";
import { StepProps } from "@/core/registry/ModuleRegistry";

// Story 1.5 — VariationsStep consolidado com StepProps canônica
// Absorveu Step4_Variations.tsx

export const VariationsStep = ({ data }: StepProps) => {

    if (!data.id) {
        return (
            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col items-center justify-center gap-4 text-center">
                <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-full">
                    <AlertCircle className="h-10 w-10 text-amber-600" />
                </div>
                <div>
                     <h3 className="text-lg font-semibold text-foreground">Produto ainda não cadastrado</h3>
                     <p className="text-muted-foreground text-sm max-w-sm mx-auto mt-2">
                         Para gerenciar as variações de essência e dimensões, finalize o cadastro inicial clicando em <strong>Concluir</strong>.
                         Você poderá editar e adicionar variações logo em seguida.
                     </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 overflow-y-auto px-2 py-2 flex flex-col h-full bg-background no-scrollbar">
             <ProductVariationsManager productId={data.id} />
        </div>
    );
};
