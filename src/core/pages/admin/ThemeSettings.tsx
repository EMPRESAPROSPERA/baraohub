
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { toast } from 'sonner';
import { themeRepository, CompanyThemeSettings } from '@/core/repositories/ThemeRepository';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { Loader2, Save, Palette, Check } from 'lucide-react';

export default function ThemeSettings() {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // State for theme settings
  const [primaryColor, setPrimaryColor] = useState("217 91% 60%"); // Default Blue
  const [radius, setRadius] = useState("0.5rem");

  // Load initial settings
  useEffect(() => {
    if (!companyId) return;

    const loadSettings = async () => {
      try {
        setIsLoading(true);
        const settings = await themeRepository.getThemeSettings(companyId);
        if (settings?.colors) {
          setPrimaryColor(settings.colors.primary);
          setRadius(settings.colors.radius);
        }
      } catch (error) {
        console.error("Erro ao carregar tema:", error);
        toast.error("Erro ao carregar configurações de tema.");
      } finally {
        setIsLoading(false);
      }
    };

    loadSettings();
  }, [companyId]);

  // Save handler
  const handleSave = async () => {
    if (!companyId) return;

    try {
      setIsSaving(true);
      const settings: CompanyThemeSettings = {
        colors: {
          primary: primaryColor,
          primaryForeground: '0 0% 98%', // Default white text
          radius: radius
        },
        gradientStyle: 'horizontal'
      };

      await themeRepository.saveThemeSettings(companyId, settings);
      
      // Force reload to apply changes immediately (simplest way effectively)
      // Ideally ThemeEngine would listen to realtime, but reload is safer for full CSS variable propagation
      toast.success("Tema salvo com sucesso! Recarregando...");
      setTimeout(() => window.location.reload(), 1500);

    } catch (error) {
      console.error("Erro ao salvar tema:", error);
      toast.error("Erro ao salvar tema.");
    } finally {
      setIsSaving(false);
    }
  };

  // Preview Style Object
  // We apply the variables locally to this specific container to preview
  const previewStyle = {
    '--primary': primaryColor,
    '--primary-foreground': '0 0% 98%',
    '--radius': radius,
  } as React.CSSProperties;

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>;
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl space-y-8 theme-neutral">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Design System</h1>
          <p className="text-muted-foreground">Personalize a aparência da sua empresa.</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving} className="bg-primary text-primary-foreground">
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Salvar Alterações
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Editor Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Palette className="h-5 w-5" /> Cores</CardTitle>
              <CardDescription>Defina a cor principal da sua marca (Formato HSL).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="primary-color">Cor Primária (HSL)</Label>
                <div className="flex gap-2">
                  <Input 
                    id="primary-color" 
                    value={primaryColor} 
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    placeholder="ex: 217 91% 60%" 
                  />
                  <div 
                    className="h-10 w-10 rounded-md border shadow-sm shrink-0" 
                    style={{ backgroundColor: `hsl(${primaryColor})` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Use valores HSL (Matiz Saturação% Luminosidade%). <br/>
                  Exemplo Azul: <code>217 91% 60%</code> <br/>
                  Exemplo Verde: <code>142 71% 45%</code> <br/>
                  Exemplo Vermelho: <code>0 84% 60%</code>
                </p>
              </div>

               <div className="space-y-2">
                <Label htmlFor="radius">Arredondamento (Border Radius)</Label>
                <div className="grid grid-cols-3 gap-2">
                  {['0rem', '0.5rem', '1rem'].map((r) => (
                    <Button 
                      key={r} 
                      variant="outline" 
                      onClick={() => setRadius(r)}
                      className={radius === r ? 'border-primary bg-primary/5' : ''}
                    >
                      {r === '0rem' ? 'Quadrado' : r === '0.5rem' ? 'Padrão' : 'Redondo'}
                      {radius === r && <Check className="ml-2 h-3 w-3" />}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview Column */}
        <div className="space-y-6">
           <Card className="border-2 border-dashed">
            <CardHeader>
              <CardTitle>Preview em Tempo Real</CardTitle>
              <CardDescription>Como os componentes aparecerão.</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Scope CSS variables to this div for preview */}
              <div style={previewStyle} className="p-6 rounded-lg border bg-background space-y-6">
                
                {/* Buttons */}
                <div className="space-y-2">
                  <Label>Botões</Label>
                  <div className="flex flex-wrap gap-2">
                    <Button>Primary Button</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                  </div>
                </div>

                {/* Brand Gradient */}
                 <div className="space-y-2">
                  <Label>Gradiente da Marca (.bg-gradient-brand)</Label>
                  <div className="h-12 w-full rounded-[var(--radius)] bg-gradient-brand flex items-center justify-center text-primary-foreground font-bold shadow-lg">
                    Brand Header / Hero Area
                  </div>
                </div>

                {/* Badges */}
                <div className="space-y-2">
                  <Label>Badges & Status</Label>
                  <div className="flex gap-2">
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80">
                      Primary
                    </span>
                     <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80">
                      Secondary
                    </span>
                  </div>
                </div>

                 {/* Cards */}
                 <div className="space-y-2">
                  <Label>Card de Exemplo</Label>
                  <div className="rounded-[var(--radius)] border bg-card text-card-foreground shadow">
                    <div className="p-6">
                      <h3 className="font-semibold leading-none tracking-tight">Título do Card</h3>
                      <p className="text-sm text-muted-foreground mt-2">
                        Este card obedece o arredondamento configurado.
                      </p>
                    </div>
                  </div>
                 </div>

              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
