import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Check, GripVertical, Settings2, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/core/ui/library/dialog";
import { Badge } from "@/core/ui/library/badge";
import { 
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/core/ui/library/select";

export function DimensionSchemaDesigner() {
  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSchema, setEditingSchema] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: "",
    label_width: "Largura",
    label_height: "Altura",
    label_length: "Comprimento",
    order_sequence: ["width", "height", "length"]
  });

  const { data: schemas = [], isLoading } = useQuery({
    queryKey: ['dimension-schemas', companyData.companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('catalog_dimension_schemas')
        .select('*')
        .eq('hub_company_id', companyData.companyId)
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!companyData.companyId
  });

  const saveMutation = useMutation({
    mutationFn: async (values: any) => {
      const payload = { 
          name: values.name,
          label_width: values.label_width,
          label_height: values.label_height,
          label_length: values.label_length,
          order_sequence: values.order_sequence,
          hub_company_id: companyData.companyId 
      };
      
      if (editingSchema) {
        const { error } = await supabase.from('catalog_dimension_schemas').update(payload).eq('id', editingSchema.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('catalog_dimension_schemas').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dimension-schemas'] });
      setIsDialogOpen(false);
      toast({ title: "Sucesso", description: "Regra dimensionais salva!" });
    },
    onError: (err: any) => {
        toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('catalog_dimension_schemas').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dimension-schemas'] });
      toast({ title: "Sucesso", description: "Esquema removido!" });
    }
  });

  const handleEdit = (schema: any) => {
      setEditingSchema(schema);
      setFormData({
          name: schema.name,
          label_width: schema.label_width,
          label_height: schema.label_height,
          label_length: schema.label_length,
          order_sequence: schema.order_sequence
      });
      setIsDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-xl font-bold tracking-tight">Regras Dinâmicas de Medidas</h3>
          <p className="text-sm text-muted-foreground max-w-lg">
            Defina como as dimensões (CxAxL) devem ser exibidas para diferentes tipos de produtos.
          </p>
        </div>
        <Button onClick={() => { 
            setEditingSchema(null); 
            setFormData({ name: "", label_width: "Largura", label_height: "Altura", label_length: "Comprimento", order_sequence: ["width", "height", "length"] }); 
            setIsDialogOpen(true); 
        }} className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" /> Nova Regra
        </Button>
      </div>

      {schemas.length === 0 ? (
          <div className="bg-muted/20 border-2 border-dashed rounded-xl p-12 text-center">
              <Settings2 className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground font-medium">Nenhuma regra personalizada definida.</p>
              <p className="text-xs text-muted-foreground/70 mt-1 italic">As regras padrão (Geral, Mobiliário, etc) continuam disponíveis.</p>
          </div>
      ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {schemas.map((schema: any) => (
              <Card key={schema.id} className="border-border/40 overflow-hidden shadow-sm hover:shadow-md transition-all">
                <CardHeader className="bg-muted/10 pb-3 border-b border-border/40">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-[11px] font-bold uppercase tracking-widest text-primary">{schema.name}</CardTitle>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-background" onClick={() => handleEdit(schema)}>
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive" onClick={() => { if(confirm('Excluir esta regra? Categorias que a utilizam voltarão para o padrão Geral.')) deleteMutation.mutate(schema.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                    <div className="flex items-center gap-2">
                         <Badge variant="outline" className="font-mono text-[9px] px-1.5 py-0 bg-background">
                            {schema.order_sequence.map((o: string) => {
                                if (o === 'width') return schema.label_width[0];
                                if (o === 'height') return schema.label_height[0];
                                if (o === 'length') return schema.label_length[0];
                            }).join('x')}
                         </Badge>
                         <span className="text-[10px] text-muted-foreground uppercase font-semibold">Sequência de Digitação</span>
                    </div>
                    
                    <div className="space-y-1.5 pt-1">
                        {schema.order_sequence.map((field: string, idx: number) => (
                            <div key={field} className="flex items-center text-xs gap-2">
                                <span className="bg-primary/10 text-primary w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold">{idx + 1}</span>
                                <span className="font-medium">{field === 'width' ? schema.label_width : field === 'height' ? schema.label_height : schema.label_length}</span>
                            </div>
                        ))}
                    </div>
                </CardContent>
              </Card>
            ))}
          </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingSchema ? 'Editar' : 'Nova'} Regra Dimensional</DialogTitle>
            <DialogDescription>Customiza como as informações de dimensões serão solicitadas no cadastro.</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground">Nome da Regra</Label>
              <Input 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value.toUpperCase()})} 
                  placeholder="EX: VIDROS, ESTRUTURADOS, ESPUMAS..." 
                  className="font-bold uppercase"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border p-4 rounded-lg bg-muted/20">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Largura (W)</Label>
                <Input className="h-8 text-xs" value={formData.label_width} onChange={e => setFormData({...formData, label_width: e.target.value})} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Altura (H)</Label>
                <Input className="h-8 text-xs" value={formData.label_height} onChange={e => setFormData({...formData, label_height: e.target.value})} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Compr./Prof (L)</Label>
                <Input className="h-8 text-xs" value={formData.label_length} onChange={e => setFormData({...formData, label_length: e.target.value})} />
              </div>
            </div>

            <div className="space-y-3">
              <Label className="uppercase text-[10px] font-bold tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Info className="h-3 w-3" /> Ordem da Sequência Visual (L x A x P)
              </Label>
              
              <div className="flex gap-2 items-center bg-background border p-2 rounded-md">
                 {formData.order_sequence.map((field, idx) => (
                     <div key={idx} className="flex-1 flex flex-col items-center bg-muted/30 p-2 rounded border border-dashed text-center">
                        <span className="text-[9px] font-bold text-primary mb-1">{idx + 1}º</span>
                        <Select 
                            value={field} 
                            onValueChange={(val) => {
                                const newOrder = [...formData.order_sequence];
                                newOrder[idx] = val;
                                setFormData({...formData, order_sequence: newOrder});
                            }}
                        >
                            <SelectTrigger className="h-7 text-[10px] px-2 font-semibold">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="width">Largura</SelectItem>
                                <SelectItem value="height">Altura</SelectItem>
                                <SelectItem value="length">Comprimento</SelectItem>
                            </SelectContent>
                        </Select>
                     </div>
                 ))}
              </div>
              <p className="text-[10px] text-muted-foreground italic text-center">Isso define a ordem dos inputs e como o texto final (ex: "80 x 210 x 30") será gerado.</p>
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
            <Button 
                onClick={() => {
                    if (!formData.name) return toast({ title: "Dê um nome à regra" });
                    saveMutation.mutate(formData);
                }}
                disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Salvando...' : 'Salvar Regra'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
