#!/usr/bin/env node

/**
 * Script de migração automática: company_id → hub_company_id
 * 
 * Este script atualiza todos os arquivos TypeScript/TSX para usar o novo modelo multi-tenant
 * substituindo .eq('company_id' por .eq('hub_company_id'
 */

const fs = require('fs');
const path = require('path');

// Diretórios a serem processados
const targetDirs = [
  'src/components',
  'src/pages',
  'src/lib'
];

// Contador de mudanças
let filesChanged = 0;
let totalReplacements = 0;

// Função para processar um arquivo
function processFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Substituições a fazer
  const replacements = [
    // .eq('company_id', ...) → .eq('hub_company_id', ...)
    [/\.eq\(['"]company_id['"],/g, ".eq('hub_company_id',"],
    
    // .eq("company_id", ...) → .eq("hub_company_id", ...)
    [/\.eq\(["']company_id["'],/g, '.eq("hub_company_id",'],
    
    // Casos com espaços
    [/\.eq\(\s*['"]company_id['"]\s*,/g, ".eq('hub_company_id',"],
  ];
  
  let newContent = content;
  let changesInFile = 0;
  
  replacements.forEach(([pattern, replacement]) => {
    const matches = newContent.match(pattern);
    if (matches) {
      changesInFile += matches.length;
      newContent = newContent.replace(pattern, replacement);
    }
  });
  
  if (changesInFile > 0) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`✅ ${filePath}: ${changesInFile} substituições`);
    filesChanged++;
    totalReplacements += changesInFile;
  }
}

// Função recursiva para percorrer diretórios
function walkDir(dir) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      walkDir(filePath);
    } else if (stat.isFile() && (file.endsWith('.ts') || file.endsWith('.tsx'))) {
      processFile(filePath);
    }
  });
}

// Executar migração
console.log('🚀 Iniciando migração: company_id → hub_company_id\n');

targetDirs.forEach(dir => {
  if (fs.existsSync(dir)) {
    console.log(`📂 Processando: ${dir}`);
    walkDir(dir);
  } else {
    console.log(`⚠️  Diretório não encontrado: ${dir}`);
  }
});

console.log(`\n✅ Migração concluída!`);
console.log(`📊 Arquivos modificados: ${filesChanged}`);
console.log(`📊 Total de substituições: ${totalReplacements}`);

