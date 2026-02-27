/**
 * Script Service - Submódulo Scripts & Utilitários
 * 
 * Serviço para descobrir, carregar e executar scripts
 */

import type { Script, ScriptCategory, ScriptSubcategory } from '../types';

export class ScriptService {
  /**
   * Carregar todos os scripts do projeto
   */
  static async loadAllScripts(): Promise<Script[]> {
    const scripts: Script[] = [];
    
    // SQL Scripts
    const sqlFiles = import.meta.glob([
      '/TESTE_*.sql',
      '/SCRIPT_*.sql',
      '/CRIAR_*.sql',
      '/CORRIGIR_*.sql',
      '/DIAGNOSTICO_*.sql',
      '/VERIFICAR_*.sql',
      '/VALIDAR_*.sql',
      '/supabase/migrations/*.sql',
    ], { query: '?raw', import: 'default', eager: false });
    
    for (const [path, loader] of Object.entries(sqlFiles)) {
      const content = await loader() as string;
      scripts.push(this.parseScript(path, content, 'sql'));
    }
    
    // JavaScript Scripts
    const jsFiles = import.meta.glob([
      '/VALIDACAO_*.js',
      '/LIMPAR_*.js',
      '/TESTE_*.js',
    ], { query: '?raw', import: 'default', eager: false });
    
    for (const [path, loader] of Object.entries(jsFiles)) {
      const content = await loader() as string;
      scripts.push(this.parseScript(path, content, 'javascript'));
    }
    
    // PowerShell Scripts
    const ps1Files = import.meta.glob([
      '/*.ps1',
    ], { query: '?raw', import: 'default', eager: false });
    
    for (const [path, loader] of Object.entries(ps1Files)) {
      const content = await loader() as string;
      scripts.push(this.parseScript(path, content, 'powershell'));
    }
    
    console.log(`🔧 [ScriptService] ${scripts.length} scripts carregados`);
    return scripts;
  }
  
  /**
   * Parsear script individual
   */
  static parseScript(
    file_path: string, 
    content: string, 
    category: ScriptCategory
  ): Script {
    const name = file_path.split('/').pop() || 'script';
    const subcategory = this.categorize(name, file_path);
    const description = this.extractDescription(content);
    const tags = this.extractTags(name, content);
    const is_safe_to_execute = this.isSafeToExecute(category, content);
    
    return {
      id: this.generateId(file_path),
      name,
      description,
      category,
      subcategory,
      file_path,
      content,
      language: category,
      is_safe_to_execute,
      tags,
      usage_count: 0,
      is_favorite: false,
    };
  }
  
  /**
   * Gerar ID único
   */
  static generateId(path: string): string {
    return path
      .replace(/\//g, '-')
      .replace(/\.(sql|js|ps1)$/, '')
      .replace(/^-/, '')
      .toLowerCase();
  }
  
  /**
   * Categorizar script
   */
  static categorize(filename: string, path: string): ScriptSubcategory {
    const upper = filename.toUpperCase();
    
    if (path.includes('supabase/migrations')) return 'Migrações';
    if (upper.includes('TESTE')) return 'Testes';
    if (upper.includes('VALIDACAO') || upper.includes('VALIDAR')) return 'Validações';
    if (upper.includes('MIGRACAO') || upper.includes('MIGRATION')) return 'Migrações';
    if (upper.includes('LIMPEZA') || upper.includes('LIMPAR')) return 'Limpeza';
    if (upper.includes('RESTART') || upper.includes('REVERTER')) return 'Automação';
    if (upper.includes('DIAGNOSTICO') || upper.includes('DEBUG')) return 'Diagnóstico';
    if (upper.includes('CRIAR_FUNCAO') || upper.includes('CORRIGIR_EXEC')) return 'Funções DB';
    if (upper.includes('SCRIPT_')) return 'Migrações de Dados';
    
    return 'Utilitários';
  }
  
  /**
   * Extrair descrição do script
   */
  static extractDescription(content: string): string {
    // Tentar comentário no topo
    const sqlComment = content.match(/^--\s*(.+)$/m);
    if (sqlComment) return sqlComment[1].trim();
    
    const jsComment = content.match(/^\/\/\s*(.+)$/m);
    if (jsComment) return jsComment[1].trim();
    
    const blockComment = content.match(/\/\*\*?\s*\*?\s*(.+?)\s*\*?\s*\*\//);
    if (blockComment) return blockComment[1].trim();
    
    return 'Sem descrição';
  }
  
  /**
   * Extrair tags
   */
  static extractTags(name: string, content: string): string[] {
    const tags = new Set<string>();
    const upper = name.toUpperCase();
    
    if (upper.includes('TESTE')) tags.add('teste');
    if (upper.includes('VALIDACAO')) tags.add('validação');
    if (upper.includes('MIGRACAO')) tags.add('migração');
    if (upper.includes('SQL')) tags.add('sql');
    if (upper.includes('ROLES')) tags.add('roles');
    if (upper.includes('CACHE')) tags.add('cache');
    if (upper.includes('LIMPEZA')) tags.add('limpeza');
    
    if (content.includes('supabase')) tags.add('supabase');
    if (content.includes('auth')) tags.add('auth');
    if (content.includes('RLS') || content.includes('POLICY')) tags.add('rls');
    if (content.includes('migration')) tags.add('migration');
    
    return Array.from(tags);
  }
  
  /**
   * Verificar se é seguro executar
   */
  static isSafeToExecute(category: ScriptCategory, content: string): boolean {
    if (category !== 'javascript') return false;
    
    // Lista negra de comandos perigosos
    const dangerousPatterns = [
      /delete\s+from/i,
      /drop\s+table/i,
      /truncate/i,
      /localStorage\.clear\(\)/,
      /document\.cookie/,
      /eval\(/,
    ];
    
    return !dangerousPatterns.some(pattern => pattern.test(content));
  }
  
  /**
   * Executar script JavaScript no browser
   */
  static async executeScript(script: Script): Promise<{ success: boolean; output: unknown }> {
    if (!script.is_safe_to_execute) {
      return {
        success: false,
        output: 'Script marcado como não-seguro para execução automática no browser.'
      };
    }
    
    if (script.category !== 'javascript') {
      return {
        success: false,
        output: 'Apenas scripts JavaScript podem ser executados no browser.'
      };
    }
    
    try {
      console.log(`🚀 [ScriptService] Executando: ${script.name}`);
      
      // Executar em escopo isolado
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      const fn = new AsyncFunction('console', script.content);
      const result = await fn(console);
      
      console.log(`✅ [ScriptService] Execução concluída:`, result);
      
      return {
        success: true,
        output: result
      };
    } catch (error) {
      console.error(`❌ [ScriptService] Erro na execução:`, error);
      
      return {
        success: false,
        output: error
      };
    }
  }
  
  /**
   * Agrupar scripts por subcategoria
   */
  static groupBySubcategory(scripts: Script[]): Record<string, Script[]> {
    return scripts.reduce((acc, script) => {
      if (!acc[script.subcategory]) {
        acc[script.subcategory] = [];
      }
      acc[script.subcategory].push(script);
      return acc;
    }, {} as Record<string, Script[]>);
  }
}


