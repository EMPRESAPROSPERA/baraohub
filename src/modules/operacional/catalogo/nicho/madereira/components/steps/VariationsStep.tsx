import React, { useMemo, useState } from "react";
import { AlertCircle, Package, Plus, Trash2 } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { toast } from "@/core/ui/library/use-toast";
import { useProductVariations } from "../../hooks/useProductVariations";
import { useStandardDimensions } from "../../hooks/useStandardDimensions";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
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
                <InitialStockForm productId={data.id} />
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

// Initial Stock Form Component
const InitialStockForm = ({ productId }: { productId: string }) => {
    const { data: companyData } = useCompanyScope();
    const currentCompanyId = companyData?.companyId;

    const { variations, isLoading: isLoadingVariations } = useProductVariations(productId);
    const { standardDimensions } = useStandardDimensions(currentCompanyId);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [quantities, setQuantities] = useState<Record<string, number>>({});

    // Get standard lengths (hardcoded fallback if needed)
    const standardLengths = useMemo(() => {
        // Try to get from standardDimensions where schema_type = 'length'
        // For now, use hardcoded list as fallback
        return [2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0];
    }, []);

    // Build entries from quantities state
    const buildEntries = () => {
        return Object.entries(quantities)
            .filter(([_, qty]) => qty > 0)
            .map(([key, qty]) => {
                const [variationId, lengthStr] = key.split('_');
                return {
                    variation_id: variationId,
                    length: parseFloat(lengthStr),
                    quantity: qty,
                };
            });
    };

    const handleQuantityChange = (variationId: string, length: number, value: number) => {
        const key = `${variationId}_${length}`;
        if (value > 0) {
            setQuantities(prev => ({ ...prev, [key]: value }));
        } else {
            setQuantities(prev => {
                const newQty = { ...prev };
                delete newQty[key];
                return newQty;
            });
        }
    };

    const handleSubmit = async () => {
        const entries = buildEntries();
        if (entries.length === 0) {
            toast({ title: "Aviso", description: "Adicione pelo menos uma quantidade.", variant: "default" });
            return;
        }

        setIsSubmitting(true);
        try {
            await api.post(`/products/${productId}/initial-stock`, { entries });
            toast({ title: "Sucesso", description: `${entries.length} entrada(s) de estoque registrada(s).` });
            setQuantities({}); // Clear form
        } catch (err: unknown) {
            console.error('Error registering initial stock:', err);
            toast({
                title: "Erro",
                description: err.response?.data?.message || "Falha ao registrar estoque.",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoadingVariations) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-center text-muted-foreground text-sm">Carregando variações...</div>
            </div>
        );
    }

    if (variations.length === 0) {
        return (
            <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                    <Package className="h-12 w-12 mx-auto text-muted-foreground/30 mb-2" />
                    <p className="text-muted-foreground text-sm">Nenhuma variação cadastrada.</p>
                    <p className="text-muted-foreground text-xs mt-1">Volte para a Etapa 2 e crie variações primeiro.</p>
                </div>
            </div>
        );
    }

    const totalEntries = Object.values(quantities).reduce((a, b) => a + (b > 0 ? 1 : 0), 0);

    return (
        <div className="space-y-6 p-4 md:p-6 max-w-6xl">
            <div>
                <h3 className="text-lg font-bold flex items-center gap-2 mb-1">
                    <Package className="h-5 w-5" />
                    Estoque Inicial
                </h3>
                <p className="text-sm text-muted-foreground">
                    Configure as quantidades de estoque para cada variação e comprimento.
                </p>
            </div>

            <div className="space-y-4">
                {variations.map((variation) => (
                    <div key={variation.id} className="border rounded-lg p-4 bg-muted/20 space-y-3">
                        <div className="font-bold text-sm flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            {variation.width}mm × {variation.thickness}mm
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {standardLengths.map((length) => (
                                <div key={`${variation.id}_${length}`} className="space-y-1">
                                    <Label className="text-[10px] font-bold text-muted-foreground">
                                        {length}m
                                    </Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="1"
                                        className="h-9 text-center text-sm font-mono [&::-webkit-outer-spin-button]:hidden [&::-webkit-inner-spin-button]:hidden [&::-moz-appearance]:textfield"
                                        placeholder="0"
                                        value={quantities[`${variation.id}_${length}`] ?? ""}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value) || 0;
                                            handleQuantityChange(variation.id, length, val);
                                        }}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                    {totalEntries} entrada(s) preenchida(s)
                </div>
                <Button
                    size="lg"
                    onClick={handleSubmit}
                    disabled={isSubmitting || totalEntries === 0}
                    className="gap-2"
                >
                    <Plus className="h-4 w-4" />
                    {isSubmitting ? "Registrando..." : "Registrar Estoque Inicial"}
                </Button>
            </div>
        </div>
    );
};
