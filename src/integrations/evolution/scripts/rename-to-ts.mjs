#!/usr/bin/env node

import { readdir, rename, stat } from 'fs/promises';
import { join, extname } from 'path';

/**
 * Script para renomear arquivos JavaScript para TypeScript
 * Seguindo as melhores práticas de migração gradual
 */

async function renameFiles(dir) {
  try {
    const items = await readdir(dir);
    
    for (const item of items) {
      const fullPath = join(dir, item);
      const stats = await stat(fullPath);
      
      if (stats.isDirectory()) {
        // Recursivamente processar subdiretórios
        await renameFiles(fullPath);
      } else if (stats.isFile()) {
        const ext = extname(item);
        
        // Renomear arquivos .js para .ts (exceto configurações)
        if (ext === '.js' && !item.includes('config') && !item.includes('setup')) {
          const newName = item.replace('.js', '.ts');
          const newPath = join(dir, newName);
          
          try {
            await rename(fullPath, newPath);
            console.log(`✅ Renomeado: ${item} → ${newName}`);
          } catch (error) {
            console.log(`⚠️  Erro ao renomear ${item}:`, error.message);
          }
        }
        
        // Renomear arquivos .jsx para .tsx
        if (ext === '.jsx') {
          const newName = item.replace('.jsx', '.tsx');
          const newPath = join(dir, newName);
          
          try {
            await rename(fullPath, newPath);
            console.log(`✅ Renomeado: ${item} → ${newName}`);
          } catch (error) {
            console.log(`⚠️  Erro ao renomear ${item}:`, error.message);
          }
        }
      }
    }
  } catch (error) {
    console.error(`❌ Erro ao processar diretório ${dir}:`, error.message);
  }
}

// Diretórios para processar
const directories = [
  'src/components',
  'src/hooks',
  'src/pages',
  'src/utils',
  'src/services',
  'src/contexts'
];

console.log('🔄 Iniciando renomeação de arquivos para TypeScript...');

async function main() {
  for (const dir of directories) {
    try {
      await renameFiles(dir);
    } catch (error) {
      console.log(`⚠️  Diretório ${dir} não encontrado ou não acessível`);
    }
  }
  
  console.log('✅ Renomeação concluída!');
  console.log('📝 Lembre-se de:');
  console.log('   1. Verificar imports quebrados');
  console.log('   2. Adicionar tipos TypeScript');
  console.log('   3. Corrigir erros de linting');
  console.log('   4. Testar funcionalidades');
}

main().catch(console.error);
