#!/usr/bin/env node

/**
 * Script de Migração de Imports de Módulos
 * 
 * Atualiza todos os imports que referenciam módulos após reorganização hierárquica.
 * Faz backup dos arquivos antes de modificar.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mapeamento de substituições: ANTES → DEPOIS
const IMPORT_MAPPINGS = [
  // Sistema CRM
  { from: '@/modules/comercial/', to: '@/modules/crm/comercial/' },
  { from: '@/modules/pos-venda/', to: '@/modules/crm/pos-venda/' },
  
  // Sistema ERP
  { from: '@/modules/financeiro/', to: '@/modules/erp/financeiro/' },
  { from: '@/modules/producao/', to: '@/modules/erp/producao/' },
  { from: '@/modules/estoque/', to: '@/modules/erp/estoque/' },
  { from: '@/modules/logistica/', to: '@/modules/erp/logistica/' },
  { from: '@/modules/fornecedores/', to: '@/modules/erp/fornecedores/' },
  
  // Sistema HR
  { from: '@/modules/rh/', to: '@/modules/hr/rh/' },
  
  // Sistema Marketing
  { from: '@/modules/marketing/', to: '@/modules/marketing/marketing/' },
  
  // Sistema Gestão
  { from: '@/modules/gestao-interna/', to: '@/modules/gestao/gestao-interna/' },
  { from: '@/modules/planejamento/', to: '@/modules/gestao/planejamento/' },
  { from: '@/modules/gestao/', to: '@/modules/gestao/gestao/' },
  
  // Sistema Precificação
  { from: '@/modules/precificacao/', to: '@/modules/precificacao/precificacao-madeiras/' },
  { from: '@/modules/precificacao-moveis/', to: '@/modules/precificacao/precificacao-moveis/' },
  
  // Sistema Parcerias
  { from: '@/modules/parceiros/', to: '@/modules/parcerias/parceiros/' },
  { from: '@/modules/indicacoes/', to: '@/modules/parcerias/indicacoes/' },
  
  // Sistema Sistema
  { from: '@/modules/dashboard/', to: '@/modules/sistema/dashboard/' },
  { from: '@/modules/configuracoes/', to: '@/modules/sistema/configuracoes/' },
  { from: '@/modules/sistema/', to: '@/modules/sistema/sistema/' },
  { from: '@/modules/integracoes/', to: '@/modules/sistema/integracoes/' },
  { from: '@/modules/relatorios/', to: '@/modules/sistema/relatorios/' },
];

// Extensões de arquivos para processar
const FILE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.json'];

// Diretórios para ignorar
const IGNORE_DIRS = ['node_modules', '.git', 'dist', 'build', '.next', '.vite'];

/**
 * Verifica se um arquivo deve ser processado
 */
function shouldProcessFile(filePath) {
  const ext = path.extname(filePath);
  return FILE_EXTENSIONS.includes(ext);
}

/**
 * Verifica se um diretório deve ser ignorado
 */
function shouldIgnoreDir(dirName) {
  return IGNORE_DIRS.includes(dirName);
}

/**
 * Processa um arquivo e atualiza imports
 */
function processFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    let changes = [];

    // Aplicar cada mapeamento
    for (const mapping of IMPORT_MAPPINGS) {
      // Buscar imports com aspas simples e duplas
      // Padrão: captura a aspa inicial, o caminho antigo, e qualquer coisa até a aspa final
      const escapedFrom = mapping.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const patterns = [
        new RegExp(`(['"])${escapedFrom}([^'"]*)(['"])`, 'g'),
      ];

      for (const pattern of patterns) {
        const matches = content.match(pattern);
        if (matches && matches.length > 0) {
          const before = content;
          content = content.replace(pattern, (match, quote1, rest, quote2) => {
            return `${quote1}${mapping.to}${rest}${quote2}`;
          });
          if (before !== content) {
            modified = true;
            changes.push(`${mapping.from} → ${mapping.to}`);
          }
        }
      }
    }

    if (modified) {
      // Criar backup
      const backupPath = `${filePath}.backup`;
      fs.writeFileSync(backupPath, fs.readFileSync(filePath));
      
      // Escrever arquivo modificado
      fs.writeFileSync(filePath, content, 'utf8');
      
      return { modified: true, changes };
    }

    return { modified: false, changes: [] };
  } catch (error) {
    console.error(`Erro ao processar ${filePath}:`, error.message);
    return { modified: false, error: error.message };
  }
}

/**
 * Processa um diretório recursivamente
 */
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
        const result = processFile(fullPath);
        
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

/**
 * Limpa arquivos de backup
 */
function cleanBackups(dirPath) {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory() && !shouldIgnoreDir(entry.name)) {
        cleanBackups(fullPath);
      } else if (entry.isFile() && fullPath.endsWith('.backup')) {
        fs.unlinkSync(fullPath);
        console.log(`Removido backup: ${fullPath}`);
      }
    }
  } catch (error) {
    console.error(`Erro ao limpar backups em ${dirPath}:`, error.message);
  }
}

/**
 * Função principal
 */
function main() {
  const srcPath = path.join(process.cwd(), 'src');
  const args = process.argv.slice(2);
  const cleanBackupFlag = args.includes('--clean-backups');

  if (cleanBackupFlag) {
    console.log('🧹 Limpando arquivos de backup...');
    cleanBackups(srcPath);
    console.log('✅ Limpeza concluída!');
    return;
  }

  console.log('🚀 Iniciando migração de imports...\n');
  console.log('Mapeamentos:');
  IMPORT_MAPPINGS.forEach(m => console.log(`  ${m.from} → ${m.to}`));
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

  console.log('\n✅ Migração concluída!');
  console.log('\n💡 Dica: Execute com --clean-backups para remover arquivos .backup após validar');
}

// Executar se chamado diretamente
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('migrate-module-imports.js')) {
  main();
}

export { processFile, IMPORT_MAPPINGS };

