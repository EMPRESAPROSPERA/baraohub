/**
 * Wiki Service - Módulo de Documentação
 * 
 * Serviço para descobrir, carregar e gerenciar documentos Markdown
 */

import type { DocumentCategory, WikiDocument } from '../types';

export class WikiService {
  /**
   * Escanear e carregar todos os documentos .md do projeto
   */
  static async getAllDocuments(): Promise<WikiDocument[]> {
    // Importar todos os .md do projeto
    const mdFiles = import.meta.glob([
      '/src/**/*.md', 
      '/docs/guides/**/*.md', // Apenas guias essenciais
      '!/docs/auditorias/**', 
      '!/docs/migrations/**',
      '!/docs/implementations/**',
      '!/docs/correcoes/**',
      '!/**/node_modules/**', 
      '!/**/dist/**'
    ], { query: '?raw', import: 'default', eager: false });
    const docs: WikiDocument[] = [];
    
    let index = 0;
    for (const [path, loader] of Object.entries(mdFiles)) {
      try {
        const content = await loader() as string;
        const metadata = this.extractMetadata(content);
        
        docs.push({
          id: this.generateId(path),
          path,
          title: metadata.title || this.extractTitleFromPath(path),
          category: this.categorizeDoc(path),
          subcategory: this.extractSubcategory(path),
          tags: metadata.tags || this.extractTags(path, content),
          content,
          excerpt: this.extractExcerpt(content),
          lastModified: metadata.date,
        });
        
        index++;
      } catch (error) {
        console.error(`Erro ao carregar ${path}:`, error);
      }
    }
    
    console.log(`📚 [WikiService] ${docs.length} documentos carregados`);
    return docs;
  }
  
  /**
   * Gerar ID único baseado no path
   */
  static generateId(path: string): string {
    return path
      .replace(/\//g, '-')
      .replace(/\.md$/, '')
      .replace(/^-/, '')
      .toLowerCase();
  }
  
  /**
   * Extrair título do caminho do arquivo
   */
  static extractTitleFromPath(path: string): string {
    const filename = path.split('/').pop()?.replace('.md', '') || 'Sem título';
    return filename
      .replace(/_/g, ' ')
      .replace(/-/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }
  
  /**
   * Categorizar documento baseado no path
   */
  static categorizeDoc(path: string): DocumentCategory {
    if (path.includes('SISTEMA_ROLES') || path.includes('ROLES')) return 'Sistema de Roles';
    if (path.includes('MIGRACAO') || path.includes('MIGRATION')) return 'Migrações';
    if (path.includes('AUDITORIA') || path.includes('AUDIT')) return 'Auditorias';
    if (path.includes('TROUBLESHOOTING') || path.includes('DEBUG')) return 'Troubleshooting';
    if (path.includes('/database/') || path.includes('DATABASE')) return 'Database';
    if (path.includes('/docs/') && path.includes('/core/')) return 'Core';
    if (path.includes('/modules/') || path.includes('MODULO')) return 'Módulos';
    if (path.includes('API') || path.includes('REFERENCE')) return 'API Reference';
    if (path.includes('GUIA') || path.includes('GUIDE')) return 'Guias';
    return 'Outros';
  }
  
  /**
   * Extrair subcategoria
   */
  static extractSubcategory(path: string): string | undefined {
    const parts = path.split('/');
    if (parts.includes('src') && parts.includes('modules')) {
      const moduleIndex = parts.indexOf('modules');
      return parts[moduleIndex + 1];
    }
    if (parts.includes('src') && parts.includes('core')) {
      const coreIndex = parts.indexOf('core');
      return parts[coreIndex + 1];
    }
    return undefined;
  }
  
  /**
   * Extrair metadata do documento (frontmatter YAML)
   */
  static extractMetadata(content: string): {
    title?: string;
    tags?: string[];
    date?: Date;
  } {
    const metadata: unknown = {};
    
    // Tentar extrair # Título (primeira linha)
    const titleMatch = content.match(/^#\s+(.+)$/m);
    if (titleMatch) {
      metadata.title = titleMatch[1].trim();
    }
    
    // Extrair tags de comentários HTML
    const tagsMatch = content.match(/<!--\s*tags:\s*(.+?)\s*-->/i);
    if (tagsMatch) {
      metadata.tags = tagsMatch[1].split(',').map(t => t.trim());
    }
    
    // Extrair data
    const dateMatch = content.match(/\*\*Data\*\*:\s*(.+)/i);
    if (dateMatch) {
      try {
        metadata.date = new Date(dateMatch[1].trim());
      } catch (e) {
        // Ignora erro de parsing de data
      }
    }
    
    return metadata;
  }
  
  /**
   * Extrair tags do path e conteúdo
   */
  static extractTags(path: string, content: string): string[] {
    const tags = new Set<string>();
    
    // Tags do filename
    const filename = path.split('/').pop()?.toUpperCase() || '';
    
    if (filename.includes('TESTE')) tags.add('teste');
    if (filename.includes('VALIDACAO')) tags.add('validação');
    if (filename.includes('MIGRACAO')) tags.add('migração');
    if (filename.includes('SQL')) tags.add('sql');
    if (filename.includes('ROLES')) tags.add('roles');
    if (filename.includes('CORE')) tags.add('core');
    
    // Tags do conteúdo (palavras-chave)
    if (content.includes('migration')) tags.add('migration');
    if (content.includes('database') || content.includes('banco')) tags.add('database');
    if (content.includes('permission') || content.includes('permissão')) tags.add('permissions');
    
    return Array.from(tags);
  }
  
  /**
   * Extrair excerpt (primeiras linhas após o título)
   */
  static extractExcerpt(content: string, maxLength: number = 200): string {
    // Remove título
    const withoutTitle = content.replace(/^#\s+.+$/m, '').trim();
    
    // Remove linhas vazias iniciais
    const lines = withoutTitle.split('\n').filter(line => line.trim());
    
    // Pega primeiras linhas até maxLength
    let excerpt = '';
    for (const line of lines) {
      if (excerpt.length + line.length > maxLength) break;
      excerpt += line + ' ';
    }
    
    return excerpt.trim() + (excerpt.length < withoutTitle.length ? '...' : '');
  }
  
  /**
   * Buscar documentos por query
   */
  static searchDocuments(docs: WikiDocument[], query: string): WikiDocument[] {
    if (!query || query.length < 2) return docs;
    
    const lowerQuery = query.toLowerCase();
    
    return docs.filter(doc => 
      doc.title.toLowerCase().includes(lowerQuery) ||
      doc.content.toLowerCase().includes(lowerQuery) ||
      doc.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
      doc.category.toLowerCase().includes(lowerQuery)
    );
  }
  
  /**
   * Agrupar documentos por categoria
   */
  static groupByCategory(docs: WikiDocument[]): Record<string, WikiDocument[]> {
    return docs.reduce((acc, doc) => {
      if (!acc[doc.category]) {
        acc[doc.category] = [];
      }
      acc[doc.category].push(doc);
      return acc;
    }, {} as Record<string, WikiDocument[]>);
  }
}


