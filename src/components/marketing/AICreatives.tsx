import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ImagePlus, Download, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AICreatives = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImagePlus className="h-5 w-5" />
            Gerador de Criativos com IA
          </CardTitle>
          <CardDescription>
            Crie imagens e vídeos otimizados para suas campanhas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Criativo</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image">Imagem</SelectItem>
                  <SelectItem value="video">Vídeo</SelectItem>
                  <SelectItem value="carousel">Carrossel</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Formato</label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feed">Feed (1:1)</SelectItem>
                  <SelectItem value="stories">Stories (9:16)</SelectItem>
                  <SelectItem value="reels">Reels (9:16)</SelectItem>
                  <SelectItem value="landscape">Paisagem (16:9)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Descrição do Criativo</label>
            <Input placeholder="Ex: Mulher usando produto fitness, fundo colorido, estilo moderno..." />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Estilo Visual</label>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground">
                Moderno
              </Badge>
              <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground">
                Minimalista
              </Badge>
              <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground">
                Colorido
              </Badge>
              <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground">
                Profissional
              </Badge>
              <Badge variant="outline" className="cursor-pointer hover:bg-primary hover:text-primary-foreground">
                Divertido
              </Badge>
            </div>
          </div>

          <Button className="w-full">
            <ImagePlus className="h-4 w-4 mr-2" />
            Gerar Criativo
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((item) => (
          <Card key={item}>
            <CardHeader>
              <CardTitle className="text-base">Criativo Gerado #{item}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="aspect-square bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center">
                <ImagePlus className="h-12 w-12 text-muted-foreground" />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Baixar
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Variação
                </Button>
              </div>
              <div className="text-xs text-muted-foreground">
                <strong>Sugestão:</strong> Use este criativo em formato Feed para máximo alcance orgânico.
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AICreatives;
