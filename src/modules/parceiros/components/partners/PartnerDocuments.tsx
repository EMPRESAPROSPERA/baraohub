import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { FileText, Download, Upload, Eye, Calendar, Folder, Search, Plus } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Document {
  id: string;
  title: string;
  description?: string;
  category: 'apresentacao' | 'comissao' | 'comunicado' | 'contrato' | 'geral';
  file_url: string;
  file_type: string;
  file_size: number;
  created_at: string;
  is_public: boolean;
}

const mockDocuments: Document[] = [
  {
    id: '1',
    title: 'Apresentação MP Corretora 2024',
    description: 'Apresentação institucional com todos os produtos e serviços',
    category: 'apresentacao',
    file_url: '/docs/apresentacao-mp-2024.pdf',
    file_type: 'application/pdf',
    file_size: 2500000,
    created_at: '2024-01-15T10:00:00Z',
    is_public: true
  },
  {
    id: '2',
    title: 'Tabela de Comissões 2024',
    description: 'Tabela atualizada com percentuais de comissão por produto',
    category: 'comissao',
    file_url: '/docs/tabela-comissoes-2024.xlsx',
    file_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    file_size: 1200000,
    created_at: '2024-01-10T15:30:00Z',
    is_public: true
  },
  {
    id: '3',
    title: 'Comunicado - Novas Diretrizes',
    description: 'Comunicado sobre novas diretrizes para parceiros',
    category: 'comunicado',
    file_url: '/docs/comunicado-diretrizes.pdf',
    file_type: 'application/pdf',
    file_size: 800000,
    created_at: '2024-01-05T09:00:00Z',
    is_public: true
  },
  {
    id: '4',
    title: 'Modelo de Contrato de Parceria',
    description: 'Modelo padrão de contrato para novos parceiros',
    category: 'contrato',
    file_url: '/docs/modelo-contrato-parceria.docx',
    file_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    file_size: 650000,
    created_at: '2023-12-20T14:15:00Z',
    is_public: false
  }
];

const categoryLabels = {
  apresentacao: 'Apresentações',
  comissao: 'Comissões',
  comunicado: 'Comunicados',
  contrato: 'Contratos',
  geral: 'Geral'
};

const categoryColors = {
  apresentacao: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  comissao: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  comunicado: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  contrato: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  geral: 'bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground dark:bg-gray-900 dark:text-gray-300'
};

export const PartnerDocuments = () => {
  const [documents, setDocuments] = useState<Document[]>(mockDocuments);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newDocument, setNewDocument] = useState({
    title: '',
    description: '',
    category: 'geral' as Document['category'],
    file: null as File | null
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('pdf')) return '📄';
    if (fileType.includes('sheet') || fileType.includes('excel')) return '📊';
    if (fileType.includes('word') || fileType.includes('document')) return '📝';
    if (fileType.includes('image')) return '🖼️';
    return '📁';
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (doc.description?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getDocumentsByCategory = (category: Document['category']) => {
    return documents.filter(doc => doc.category === category);
  };

  const handleUpload = () => {
    if (!newDocument.title || !newDocument.file) {
      return;
    }

    const document: Document = {
      id: Date.now().toString(),
      title: newDocument.title,
      description: newDocument.description,
      category: newDocument.category,
      file_url: URL.createObjectURL(newDocument.file),
      file_type: newDocument.file.type,
      file_size: newDocument.file.size,
      created_at: new Date().toISOString(),
      is_public: true
    };

    setDocuments(prev => [document, ...prev]);
    setNewDocument({ title: '', description: '', category: 'geral', file: null });
    setIsUploadModalOpen(false);
  };

  const handleDownload = (doc: Document) => {
    // Em um caso real, seria feito o download do arquivo
    console.log('Downloading:', doc.title);
  };

  const DocumentCard = ({ document }: { document: Document }) => (
    <Card className="group hover:shadow-lg transition-all duration-200 border-0 bg-gradient-to-br from-background via-background/80 to-muted/20">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-2xl">{getFileIcon(document.file_type)}</div>
            <div className="flex-1">
              <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
                {document.title}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {formatFileSize(document.file_size)}
              </p>
            </div>
          </div>
          <Badge className={categoryColors[document.category]}>
            {categoryLabels[document.category]}
          </Badge>
        </div>

        {document.description && (
          <p className="text-xs text-muted-foreground mb-4 line-clamp-2">
            {document.description}
          </p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>
              {formatDistanceToNow(new Date(document.created_at), { 
                addSuffix: true, 
                locale: ptBR 
              })}
            </span>
          </div>

          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => handleDownload(document)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => handleDownload(document)}
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Documentos
          </h2>
          <p className="text-muted-foreground">Central de documentos e recursos</p>
        </div>
        
        <Dialog open={isUploadModalOpen} onOpenChange={setIsUploadModalOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-lg hover:shadow-xl transition-all duration-200">
              <Upload className="h-4 w-4 mr-2" />
              Upload Documento
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Upload de Documento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={newDocument.title}
                  onChange={(e) => setNewDocument(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Nome do documento"
                />
              </div>
              
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  value={newDocument.description}
                  onChange={(e) => setNewDocument(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descrição opcional do documento"
                  rows={3}
                />
              </div>
              
              <div>
                <Label htmlFor="category">Categoria</Label>
                <Select 
                  value={newDocument.category} 
                  onValueChange={(value) => setNewDocument(prev => ({ ...prev, category: value as Document['category'] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="file">Arquivo *</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={(e) => setNewDocument(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button onClick={handleUpload} className="flex-1" disabled={!newDocument.title || !newDocument.file}>
                  Fazer Upload
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setIsUploadModalOpen(false)}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <Card className="shadow-lg border-0 bg-gradient-to-r from-background via-background/80 to-muted/20">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Pesquisar documentos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filtrar por categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Documentos por Categoria */}
      <Tabs defaultValue="all" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="all" className="flex items-center gap-2">
            <Folder className="h-4 w-4" />
            Todos
          </TabsTrigger>
          {Object.entries(categoryLabels).map(([key, label]) => (
            <TabsTrigger key={key} value={key} className="flex items-center gap-2">
              <span>{getDocumentsByCategory(key as Document['category']).length}</span>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="all" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDocuments.map(document => (
              <DocumentCard key={document.id} document={document} />
            ))}
          </div>
        </TabsContent>

        {Object.keys(categoryLabels).map(category => (
          <TabsContent key={category} value={category} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {getDocumentsByCategory(category as Document['category']).map(document => (
                <DocumentCard key={document.id} document={document} />
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {filteredDocuments.length === 0 && (
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhum documento encontrado</h3>
            <p className="text-muted-foreground">
              Tente ajustar os filtros ou faça upload de novos documentos.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};