import React from "react";
import { AlertCircle } from "lucide-react";
import { StepProps } from "@/core/registry/ModuleRegistry";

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
                        Para registrar estoque inicial, finalize o cadastro inicial clicando em <strong>Concluir</strong>.
                        Você poderá adicionar o estoque logo em seguida.
                    </p>
                </div>
            </div>
        );
    }

    const usesDimensionalInitialStock = data.dof_required || data.requires_dof;
    const isWoodWithoutDof = data.is_wood && !usesDimensionalInitialStock;

    return (
        <div className="flex-1 overflow-y-auto px-2 py-2 flex flex-col h-full bg-background no-scrollbar">
            {usesDimensionalInitialStock ? (
                <div className="flex-1 flex items-center justify-center text-center text-muted-foreground">
                    <p className="text-sm max-w-md">
                        Madeira com DOF usa entrada rastreável em Estoque &gt; DOF/Lotes após concluir o cadastro.
                    </p>
                </div>
            ) : isWoodWithoutDof ? (
                <div className="flex-1 flex items-center justify-center text-center text-muted-foreground">
                    <p className="text-sm">
                        Madeira sem DOF usa entrada comum de estoque após concluir o cadastro.
                    </p>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center text-center text-muted-foreground">
                    <p className="text-sm">Estoque inicial não disponível para produtos não-madeira.</p>
                </div>
            )}
        </div>
    );
};
