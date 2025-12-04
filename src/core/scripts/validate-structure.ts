/**
 * Script de Validação da Estrutura do Core
 * 
 * Verifica se o core está 100% auto-contido e portável
 */

import * as fs from 'fs';
import * as path from 'path';

interface ValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    totalFiles: number;
    externalImports: number;
    internalImports: number;
  };
}

const EXTERNAL_PATTERNS = [
  /@\/integrations\/supabase\/client/g,
  /@\/components\/ui\//g,
  /@\/modules\/(?!.*from.*@\/core)/g, // Imports de módulos externos
];

const ALLOWED_EXTERNAL = [
  'react',
  'react-dom',
  'react-router-dom',
  '@supabase/supabase-js',
  '@tanstack/react-query',
  'lucide-react',
  'sonner',
];

function validateFile(filePath: string): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // Verificar imports externos não permitidos
    EXTERNAL_PATTERNS.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        errors.push(`${filePath}: Import externo detectado - ${matches[0]}`);
      }
    });
    
    // Verificar imports de módulos específicos do projeto
    if (content.includes('@/modules/') && !content.includes('@/core/modules/')) {
      warnings.push(`${filePath}: Possível import de módulo externo`);
    }
    
  } catch (error) {
    warnings.push(`${filePath}: Erro ao ler arquivo`);
  }
  
  return { errors, warnings };
}

function walkDirectory(dir: string, results: ValidationResult): void {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      // Ignorar node_modules, dist, etc
      if (!['node_modules', 'dist', '.git'].includes(file)) {
        walkDirectory(filePath, results);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      results.stats.totalFiles++;
      const { errors, warnings } = validateFile(filePath);
      results.errors.push(...errors);
      results.warnings.push(...warnings);
      
      if (errors.length > 0) {
        results.stats.externalImports++;
      } else {
        results.stats.internalImports++;
      }
    }
  });
}

export function validateCoreStructure(corePath: string = './src/core'): ValidationResult {
  const results: ValidationResult = {
    success: true,
    errors: [],
    warnings: [],
    stats: {
      totalFiles: 0,
      externalImports: 0,
      internalImports: 0,
    },
  };
  
  console.log('🔍 Validando estrutura do core...\n');
  
  walkDirectory(corePath, results);
  
  results.success = results.errors.length === 0;
  
  // Relatório
  console.log('📊 RESULTADOS:\n');
  console.log(`Total de arquivos: ${results.stats.totalFiles}`);
  console.log(`Arquivos auto-contidos: ${results.stats.internalImports}`);
  console.log(`Arquivos com imports externos: ${results.stats.externalImports}`);
  console.log(`\nErros: ${results.errors.length}`);
  console.log(`Avisos: ${results.warnings.length}\n`);
  
  if (results.errors.length > 0) {
    console.log('❌ ERROS ENCONTRADOS:\n');
    results.errors.forEach(err => console.log(`  - ${err}`));
    console.log('');
  }
  
  if (results.warnings.length > 0) {
    console.log('⚠️  AVISOS:\n');
    results.warnings.forEach(warn => console.log(`  - ${warn}`));
    console.log('');
  }
  
  if (results.success) {
    console.log('✅ Core está 100% auto-contido e portável!');
  } else {
    console.log('❌ Core possui dependências externas que precisam ser corrigidas.');
  }
  
  const percentage = Math.round((results.stats.internalImports / results.stats.totalFiles) * 100);
  console.log(`\n📈 Portabilidade: ${percentage}%`);
  
  return results;
}

// Executar se chamado diretamente
if (require.main === module) {
  validateCoreStructure();
}

