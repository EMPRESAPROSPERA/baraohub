import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { 
  Archive, 
  Download, 
  ExternalLink, 
  Eye, 
  File, 
  FileText, 
  Filter,
  Image,
  Music,
  Search,
  Video
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import styles from './SupportMaterialsPanel.module.css';

export interface SupportMaterial {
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

export interface SupportMaterialsPanelProps {
  onMaterialSelect?: (material: SupportMaterial) => void;
  onMaterialSend?: (material: SupportMaterial) => void;
}

export const SupportMaterialsPanel: React.FC<SupportMaterialsPanelProps> = ({
  onMaterialSelect,
  onMaterialSend
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Buscar materiais de apoio
  const { data: materials = [], isLoading } = useQuery({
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

  // Filtrar materiais
  const filteredMaterials = materials.filter(material => {
    const matchesSearch = material.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         material.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         material.conv_tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'all' || material.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  // Categorias �nicas
  const categories = ['all', ...Array.from(new Set(materials.map(m => m.category)))];

  // Fun��o para obter �cone baseado no tipo de arquivo
  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (fileType.startsWith('video/')) return <Video className="h-4 w-4" />;
    if (fileType.startsWith('audio/')) return <Music className="h-4 w-4" />;
    if (fileType.includes('pdf') || fileType.includes('document')) return <FileText className="h-4 w-4" />;
    return <Archive className="h-4 w-4" />;
  };

  // Fun��o para formatar tamanho do arquivo
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Fun��o para obter cor do badge baseada na categoria
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'geral': 'bg-muted/50 dark:bg-muted/30 text-gray-800',
      'produtos': 'bg-blue-100 text-blue-800',
      'servicos': 'bg-green-100 text-green-800',
      'promocoes': 'bg-orange-100 text-orange-800',
      'treinamento': 'bg-purple-100 text-purple-800',
      'suporte': 'bg-red-100 text-red-800'
    };
    return colors[category] || 'bg-muted/50 dark:bg-muted/30 text-gray-800';
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <div className={styles.headerIcon}>
            <FileText className={styles.headerIconSvg} />
          </div>
          <h3 className={styles.headerText}>
            Materiais de Apoio
          </h3>
        </div>
        
        {/* Filtros */}
        <div className={styles.filters}>
          <div className={styles.searchWrapper}>
            <Search className={styles.searchIcon} />
            <Input
              placeholder="Buscar materiais..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className={styles.categorySelect}>
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              {categories.map(category => (
                <SelectItem key={category} value={category}>
                  {category === 'all' ? 'Todas' : category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Lista de Materiais */}
      <div className={styles.content}>
        {isLoading ? (
          <div className={styles.loadingSkeleton}>
            {[...Array(3)].map((_, i) => (
              <div key={i} className={styles.skeletonItem}>
                <div className={styles.skeletonBox}></div>
              </div>
            ))}
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className={styles.emptyState}>
            <File className={styles.emptyIcon} />
            <p className={styles.emptyText}>
              {searchTerm || selectedCategory !== 'all' 
                ? 'Nenhum material encontrado'
                : 'Nenhum material dispon�vel'
              }
            </p>
          </div>
        ) : (
          filteredMaterials.map((material) => (
            <Card key={material.id} className="hover:shadow-sm transition-shadow cursor-pointer group">
              <CardContent className={styles.materialCard}>
                <div className={styles.materialContent}>
                  <div className={styles.materialIcon}>
                    {getFileIcon(material.file_type)}
                  </div>
                  
                  <div className={styles.materialBody}>
                    <div className={styles.materialHeader}>
                      <div className={styles.materialInfo}>
                        <h4 className={styles.materialTitle}>
                          {material.title}
                        </h4>
                        {material.description && (
                          <p className={styles.materialDescription}>
                            {material.description}
                          </p>
                        )}
                      </div>
                      
                      <div className={styles.materialActions}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className={styles.actionButton}
                          onClick={() => window.open(material.file_url, '_blank')}
                          title="Visualizar"
                        >
                          <Eye className={styles.actionIcon} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className={styles.actionButton}
                          onClick={() => window.open(material.file_url, '_blank')}
                          title="Download"
                        >
                          <Download className={styles.actionIcon} />
                        </Button>
                        {onMaterialSend && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className={styles.actionButton}
                            onClick={() => onMaterialSend(material)}
                            title="Enviar"
                          >
                            <ExternalLink className={styles.actionIcon} />
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div className={styles.materialFooter}>
                      <Badge 
                        variant="secondary" 
                        className={`${styles.categoryBadge} ${getCategoryColor(material.category)}`}
                      >
                        {material.category}
                      </Badge>
                      <span className={styles.fileSize}>
                        {formatFileSize(material.file_size)}
                      </span>
                    </div>
                    
                    {material.conv_tags.length > 0 && (
                      <div className={styles.materialTags}>
                        {material.conv_tags.slice(0, 2).map((tag, index) => (
                          <Badge key={index} variant="outline" className={styles.tagBadge}>
                            {tag}
                          </Badge>
                        ))}
                        {material.conv_tags.length > 2 && (
                          <Badge variant="outline" className={styles.tagBadge}>
                            +{material.conv_tags.length - 2}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
