import { useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
  BookOpen,
  Download,
  Eye,
  Info,
  Layers,
  Maximize2,
  Package,
  Pencil,
  Plus,
  Tag,
  Trash2
} from "lucide-react";
import { QRCodeSVG } from 'qrcode.react';
import { cn } from "@/core/ui/utils";
import { WoodStockByLengthTable } from "@/modules/operacional/estoque/nicho/madereira/components/WoodStockByLengthTable";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  category_name?: string;
  description?: string;
  unit_of_measure?: string;
  tags?: string[];
  material?: string;
  processing_type?: string;
  current_quantity: number;
  sellPrice?: number;
  costPrice?: number;
  image_url?: string;
  planing_surcharge_percent?: number;
}

interface ProductViewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  product: CatalogItem | null;
  onEdit?: (product: CatalogItem) => void;
  onDelete?: (id: string) => void;
  companyId?: string | null;
}

export function ProductViewDialog({ 
  isOpen, 
  onClose, 
  product, 
  onEdit, 
  onDelete,
  companyId 
}: ProductViewDialogProps) {
  if (!product) return null;

  const isMadereira = !!product.material;
  const unitLabel = product.unit_of_measure || 'un';

  const downloadQRCode = () => {
    const svg = document.getElementById('view-product-qr-code');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');

      const downloadLink = document.createElement('a');
      downloadLink.download = `QR-${product.sku}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 pb-4 border-b bg-muted/30">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider">
                  {product.sku}
                </Badge>
                {product.category_name && (
                  <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
                    <Tag className="h-3 w-3 mr-1" />
                    {product.category_name}
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-2xl font-bold tracking-tight">
                {product.name}
              </DialogTitle>
              <DialogDescription className="text-sm">
                Visualização detalhada do item no catálogo
              </DialogDescription>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="h-9 px-3 gap-2"
                onClick={() => onEdit?.(product)}
              >
                <Pencil className="h-4 w-4" />
                Editar
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-9 px-3 text-destructive hover:bg-destructive/10 border-destructive/20"
                onClick={() => onDelete?.(product.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Imagem e Info Rápida */}
            <div className="md:col-span-4 space-y-6">
              <div className="aspect-square rounded-2xl border bg-muted/50 flex items-center justify-center overflow-hidden relative group">
                {product.image_url ? (
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-muted-foreground/30 flex flex-col items-center">
                    <Package className="h-20 w-20 mb-2 stroke-[1]" />
                    <span className="text-[10px] uppercase font-bold tracking-widest">Sem Imagem</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <Maximize2 className="h-8 w-8 text-white" />
                </div>
              </div>

              <div className="bg-muted/30 rounded-xl p-4 border border-border/40 space-y-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="bg-white p-2 rounded-lg shadow-sm border border-border/40">
                    <QRCodeSVG
                      id="view-product-qr-code"
                      value={product.sku}
                      size={120}
                      level="H"
                    />
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 text-[10px] uppercase font-bold tracking-wide text-muted-foreground" onClick={downloadQRCode}>
                    <Download className="h-3 w-3 mr-1" /> Baixar QR
                  </Button>
                </div>
              </div>
            </div>

            {/* Detalhes Técnicos e Comerciais */}
            <div className="md:col-span-8 space-y-8">
              {/* Grid de Atributos */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider flex items-center gap-1">
                    <Layers className="h-3 w-3 text-primary" /> Unidade
                  </span>
                  <p className="font-semibold text-lg">{unitLabel}</p>
                </div>
                
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider flex items-center gap-1">
                    <Package className="h-3 w-3 text-primary" /> Qtd. Total
                  </span>
                  <p className="font-semibold text-lg">{product.current_quantity.toFixed(2)} {unitLabel}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider flex items-center gap-1">
                    <Info className="h-3 w-3 text-primary" /> Processamento
                  </span>
                  <p className="font-semibold text-lg capitalize">{product.processing_type || 'Padrão'}</p>
                </div>

                {isMadereira && (
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider flex items-center gap-1">
                      <BookOpen className="h-3 w-3 text-primary" /> Madeira
                    </span>
                    <p className="font-semibold text-lg">{product.material}</p>
                  </div>
                )}

                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider flex items-center gap-1">
                    <Tag className="h-3 w-3 text-emerald-500" /> Preço Venda
                  </span>
                  <p className="font-bold text-lg text-emerald-600 dark:text-emerald-400">
                    {product.sellPrice ? `R$ ${product.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '-'}
                  </p>
                </div>

                {product.planing_surcharge_percent ? (
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider flex items-center gap-1">
                      <Plus className="h-3 w-3 text-blue-500" /> Acréscimo
                    </span>
                    <p className="font-semibold text-lg text-blue-600">+{product.planing_surcharge_percent}%</p>
                  </div>
                ) : null}
              </div>

              {/* Descrição */}
              {product.description && (
                <div className="bg-muted/20 p-4 rounded-xl border border-dashed border-border/60">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/60 tracking-wider mb-2 block">Descrição Adicional</span>
                  <p className="text-sm text-foreground/80 leading-relaxed italic">
                    "{product.description}"
                  </p>
                </div>
              )}

              {/* Tabela de Estoque por Tamanho (Madereira Context) */}
              {isMadereira && companyId && (
                <div className="space-y-4 pt-4 border-t border-border/40">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                      <div className="h-5 w-1 bg-primary rounded-full" />
                      Disponibilidade por Comprimento
                    </h3>
                  </div>
                  <div className="rounded-xl border border-border/30 overflow-hidden bg-card shadow-sm">
                    <WoodStockByLengthTable 
                      productId={product.id}
                      companyId={companyId}
                      readonly={true}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 border-t bg-muted/40 gap-2">
            <Button variant="outline" onClick={onClose} className="h-9 px-6 font-bold text-[11px] uppercase tracking-wide">
              Fechar Detalhes
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
