
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Alert, AlertDescription, AlertTitle } from "@/core/ui/library/alert";
import { Info, ShieldCheck } from 'lucide-react';

export const SalesModule = () => {
    return (
        <div className="space-y-6">
            <Card className="border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/20">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                            <ShieldCheck className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                            <h3 className="font-medium text-purple-900 dark:text-purple-100">
                                Módulo de Vendas (Broker)
                            </h3>
                            <p className="text-sm text-purple-700 dark:text-purple-300">
                                Gestão de Apólices e Seguros
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Nova Apólice</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">Funcionalidade stub para Corretora.</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Renovações</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">Funcionalidade stub para Corretora.</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};
