import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/core/ui/library/dialog';
import { useToast } from "@/core/ui/hooks/useToast";
import { 
  Plus, 
  Upload, 
  FileText, 
  Image, 
  Video, 
  Music, 
  Archive, 
  Download, 
  Edit, 
  Trash2,
  Search,
  Filter,
  FolderOpen
} from 'lucide-react';

interface SupportMaterial {
  id: string;
  title: string;
  description?: string;
  file_url: string;
  file_name: string;
  file_size?: number;
  file_type: string;
  category: string;
  tags: string[];
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

const SupportMaterialsPage: React.FC = () => {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [editingMaterial, setEditingMaterial] = useState<SupportMaterial | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar materiais
  const { data: materials = [], isLoading, error } = useQuery({
    queryKey: ['support-materials'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_materials')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as SupportMaterial[];
    }
  });

  // Mutação para deletar material
  const deleteMaterialMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('support_materials')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-materials'] });
      toast({
        title: "Material removido",
        description: "O material foi removido com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.msg_content || "Erro ao remover material",
        variant: "destructive",
      });
    }
  });

  // Filtrar materiais
  const filteredMaterials = materials.filter(material => {
    const matchesSearch = material.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         material.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         material.conv_tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'all' || material.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Categorias únicas
  const categories = ['all', ...Array.from(new Set(materials.map(m => m.category)))];

  // Função para obter ícone baseado no tipo de arquivo
  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) return <Image className="h-5 w-5" />;
    if (fileType.startsWith('video/')) return <Video className="h-5 w-5" />;
    if (fileType.startsWith('audio/')) return <Music className="h-5 w-5" />;
    if (fileType.includes('pdf') || fileType.includes('document')) return <FileText className="h-5 w-5" />;
    return <Archive className="h-5 w-5" />;
  };

  // Função para formatar tamanho do arquivo
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Componente de filtros
  const filtersComponent = (
    <div className="flex gap-4 items-center">
      <div className="flex-1">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar materiais..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      <div className="w-48">
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger>
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(category => (
              <SelectItem key={category} value={category}>
                {category === 'all' ? 'Todas as categorias' : category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  // Conteúdo principal
  const renderContent = () => {
    if (filteredMaterials.length === 0) {
      return (
        <Card>
          <CardContent className="p-12 text-center">
            <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum material encontrado</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || selectedCategory !== 'all' 
                ? 'Tente ajustar os filtros de busca'
                : 'Comece adicionando seu primeiro material de apoio'
              }
            </p>
            {!searchTerm && selectedCategory === 'all' && (
              <Button onClick={() => setIsUploadModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Material
              </Button>
            )}
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMaterials.map((material) => (
          <Card key={material.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {getFileIcon(material.file_type)}
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-sm truncate">{material.title}</CardTitle>
                    <CardDescription className="text-xs">
                      {formatFileSize(material.file_size)}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(material.file_url, '_blank')}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMaterialMutation.mutate(material.id)}
                    disabled={deleteMaterialMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {material.description && (
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                  {material.description}
                </p>
              )}
              <div className="flex flex-wrap gap-1 mb-3">
                <Badge variant="secondary" className="text-xs">
                  {material.category}
                </Badge>
                {material.conv_tags.slice(0, 2).map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {material.conv_tags.length > 2 && (
                  <Badge variant="outline" className="text-xs">
                    +{material.conv_tags.length - 2}
                  </Badge>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                Criado em {new Date(material.conv_created_at).toLocaleDateString('pt-BR')}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Materiais de Apoio
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Gerencie e organize materiais para suporte ao atendimento
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={isUploadModalOpen} onOpenChange={setIsUploadModalOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar Material
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Adicionar Material de Apoio</DialogTitle>
                  <DialogDescription>
                    Faça upload de um arquivo e configure as informações do material
                  </DialogDescription>
                </DialogHeader>
                <MaterialUploadForm 
                  onSuccess={() => {
                    setIsUploadModalOpen(false);
                    queryClient.invalidateQueries({ queryKey: ['support-materials'] });
                  }}
                  onCancel={() => setIsUploadModalOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-card/50 dark:bg-card/30">
        {filtersComponent}
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-sm text-muted-foreground">Carregando materiais...</p>
            </div>
          </div>
        ) : (
          renderContent()
        )}
      </div>
    </div>
  );
};

// Componente para upload de material
const MaterialUploadForm: React.FC<{
  onSuccess: () => void;
  onCancel: () => void;
}> = ({ onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'geral',
    tags: '',
    file: null as File | null
  });
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.file) {
      toast({
        title: "Erro",
        description: "Por favor, selecione um arquivo",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      // Upload do arquivo
      const fileExt = formData.file.name.split('.').pop();
      const fileName = `materiais-apoio/${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('support-materials')
        .upload(fileName, formData.file);

      if (uploadError) throw uploadError;

      // Obter URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('support-materials')
        .getPublicUrl(uploadData.path);

      // Salvar no banco
      const { error: dbError } = await supabase
        .from('support_materials')
        .insert({
          title: formData.title,
          description: formData.description || null,
          file_url: publicUrl,
          file_name: formData.file.name,
          file_size: formData.file.size,
          file_type: formData.file.type,
          category: formData.category,
          tags: formData.conv_tags ? formData.conv_tags.split(',').map(tag => tag.trim()) : []
        });

      if (dbError) throw dbError;

      toast({
        title: "Sucesso",
        description: "Material adicionado com sucesso!",
      });

      onSuccess();
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.msg_content || "Erro ao adicionar material",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="title">Título *</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
          required
        />
      </div>

      <div>
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="category">Categoria</Label>
        <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="geral">Geral</SelectItem>
            <SelectItem value="produtos">Produtos</SelectItem>
            <SelectItem value="servicos">Serviços</SelectItem>
            <SelectItem value="promocoes">Promoções</SelectItem>
            <SelectItem value="treinamento">Treinamento</SelectItem>
            <SelectItem value="suporte">Suporte</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="tags">Tags (separadas por vírgula)</Label>
        <Input
          id="tags"
          value={formData.conv_tags}
          onChange={(e) => setFormData(prev => ({ ...prev, tags: e.target.value }))}
          placeholder="ex: urgente, importante, novidade"
        />
      </div>

      <div>
        <Label htmlFor="file">Arquivo *</Label>
        <Input
          id="file"
          type="file"
          onChange={(e) => setFormData(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
          required
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isUploading}>
          {isUploading ? 'Enviando...' : 'Adicionar Material'}
        </Button>
      </div>
    </form>
  );
};

export default SupportMaterialsPage;
