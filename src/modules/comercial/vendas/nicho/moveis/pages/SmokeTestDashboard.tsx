import { useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { runFurnitureSmokeTest } from "../services/SmokeTestService";
import { CheckCircle2, XCircle, Play, Loader2 } from "lucide-react";

export default function SmokeTestDashboard() {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{ success: boolean; steps?: string[]; error?: string } | null>(null);

  const handleRunTest = async () => {
    setLoading(true);
    setResults(null);
    try {
      const res = await runFurnitureSmokeTest();
      setResults(res);
    } catch (e) {
      setResults({ success: false, error: "Erro crítico ao executar script" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <Card className="border-blue-200 bg-blue-50/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-800">
            Ambiente de Teste: Barão dos Móveis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Este painel executa um fluxo completo (Orçamento → PDF → Aprovação → Pedido → OS → Qualidade → Logística) 
            usando IDs reais para validar a integridade do sistema.
          </p>
          
          <Button 
            onClick={handleRunTest} 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
            {loading ? "Executando Testes..." : "Iniciar Validação Completa"}
          </Button>
        </CardContent>
      </Card>

      {results && (
        <Card className={results.success ? "border-green-200" : "border-red-200"}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              {results.success ? (
                <><CheckCircle2 className="text-green-600" /> Sucesso</>
              ) : (
                <><XCircle className="text-red-600" /> Falha no Teste</>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {results.success ? (
              <ul className="space-y-2">
                {results.steps?.map((step, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-500" /> {step}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 bg-red-50 text-red-700 rounded-md text-sm font-mono">
                {results.error}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
