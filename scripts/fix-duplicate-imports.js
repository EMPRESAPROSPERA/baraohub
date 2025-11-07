#!/usr/bin/env node

/**
 * Script de Correção de Imports Duplicados
 * 
 * Remove paths duplicados que foram criados incorretamente pelo script de migração:
 * - gestao/gestao/ → gestao/
 * - sistema/sistema/ → sistema/
 * - marketing/marketing/ → marketing/
 * - precificacao/precificacao/ → precificacao/
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mapeamento de correções: paths duplicados → paths corretos
const FIX_MAPPINGS = [
  // Remover duplicações
  { from: '@/modules/gestao/gestao/', to: '@/modules/gestao/' },
  { from: '@/modules/sistema/sistema/', to: '@/modules/sistema/' },
  { from: '@/modules/marketing/marketing/', to: '@/modules/marketing/' },
  { from: '@/modules/precificacao/precificacao/', to: '@/modules/precificacao/' },
  
  // Paths triplicados (casos extremos)
  { from: '@/modules/gestao/gestao/gestao/', to: '@/modules/gestao/' },
  { from: '@/modules/sistema/sistema/sistema/', to: '@/modules/sistema/' },
  { from: '@/modules/marketing/marketing/marketing/', to: '@/modules/marketing/' },
];

const FILE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
const IGNORE_DIRS = ['node_modules', '.git', 'dist', 'build', '.next', '.vite', 'backup'];

function shouldProcessFile(filePath) {
  const ext = path.extname(filePath);
  return FILE_EXTENSIONS.includes(ext) && !filePath.endsWith('.backup');
}

function shouldIgnoreDir(dirName) {
  return IGNORE_DIRS.includes(dirName);
}

function fixFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    let changes = [];

    for (const mapping of FIX_MAPPINGS) {
      const escapedFrom = mapping.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(escapedFrom, 'g');
      
      if (pattern.test(content)) {
        const before = content;
        content = content.replace(pattern, mapping.to);
        if (before !== content) {
          modified = true;
          changes.push(`${mapping.from} → ${mapping.to}`);
        }
      }
    }

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      return { modified: true, changes };
    }

    return { modified: false, changes: [] };
  } catch (error) {
    console.error(`Erro ao processar ${filePath}:`, error.message);
    return { modified: false, error: error.message };
  }
}

function processDirectory(dirPath, stats = { filesProcessed: 0, filesModified: 0, errors: [] }) {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        if (!shouldIgnoreDir(entry.name)) {
          processDirectory(fullPath, stats);
        }
      } else if (entry.isFile() && shouldProcessFile(fullPath)) {
        stats.filesProcessed++;
        const result = fixFile(fullPath);
        
        if (result.modified) {
          stats.filesModified++;
          console.log(`✓ ${fullPath}`);
          if (result.changes.length > 0) {
            result.changes.forEach(change => console.log(`  ${change}`));
          }
        }
        
        if (result.error) {
          stats.errors.push({ file: fullPath, error: result.error });
        }
      }
    }

    return stats;
  } catch (error) {
    console.error(`Erro ao processar diretório ${dirPath}:`, error.message);
    stats.errors.push({ dir: dirPath, error: error.message });
    return stats;
  }
}

function main() {
  const srcPath = path.join(process.cwd(), 'src');

  console.log('🔧 Corrigindo imports duplicados...\n');
  console.log('Correções:');
  FIX_MAPPINGS.forEach(m => console.log(`  ${m.from} → ${m.to}`));
  console.log('\n');

  if (!fs.existsSync(srcPath)) {
    console.error(`❌ Diretório src não encontrado: ${srcPath}`);
    process.exit(1);
  }

  const stats = processDirectory(srcPath);

  console.log('\n📊 Estatísticas:');
  console.log(`  Arquivos processados: ${stats.filesProcessed}`);
  console.log(`  Arquivos modificados: ${stats.filesModified}`);
  
  if (stats.errors.length > 0) {
    console.log(`  Erros: ${stats.errors.length}`);
    stats.errors.forEach(err => {
      console.error(`    ${err.file || err.dir}: ${err.error}`);
    });
  }

  console.log('\n✅ Correção concluída!');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('fix-duplicate-imports.js')) {
  main();
}

export { fixFile, FIX_MAPPINGS };

