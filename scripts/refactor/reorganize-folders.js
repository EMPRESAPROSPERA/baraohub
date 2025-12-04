import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

// Mapeamento de movimentações
const moves = [
  // Lumber modules → erp-lumber/
  { from: 'src/modules/erp/estoque', to: 'src/modules/erp-lumber/estoque-erp' },
  { from: 'src/modules/estoque', to: 'src/modules/erp-lumber/estoque' },
  { from: 'src/modules/erp/producao', to: 'src/modules/erp-lumber/producao' },
  { from: 'src/modules/erp/fornecedores', to: 'src/modules/erp-lumber/fornecedores' },
  { from: 'src/modules/erp/logistica', to: 'src/modules/erp-lumber/logistica' },
  { from: 'src/modules/precificacao', to: 'src/modules/erp-lumber/precificacao' },
  { from: 'src/modules/hr', to: 'src/modules/erp-lumber/rh' },
  
  // Flatten CRM
  { from: 'src/modules/crm/comercial/atendimento', to: 'src/modules/atendimento' },
  { from: 'src/modules/crm/comercial/crm', to: 'src/modules/crm' },
  { from: 'src/modules/crm/comercial/vendas', to: 'src/modules/vendas' },
  { from: 'src/modules/crm/comercial/disparo', to: 'src/modules/disparo' },
  { from: 'src/modules/crm/comercial/indicadores', to: 'src/modules/indicadores' },
  { from: 'src/modules/crm/pos-venda', to: 'src/modules/pos-venda' },
  
  // Flatten Parcerias
  { from: 'src/modules/parcerias/parceiros', to: 'src/modules/parceiros' },
  { from: 'src/modules/parcerias/indicacoes', to: 'src/modules/indicacoes' },
  
  // Move Financeiro
  { from: 'src/modules/erp/financeiro', to: 'src/modules/financeiro' },
  
  // Move Sistema
  { from: 'src/modules/sistema/configuracoes', to: 'src/modules/configuracoes' },
  { from: 'src/modules/sistema/integracoes', to: 'src/modules/integracoes' }
];

// Mapeamento de imports
const importMappings = {
  '@/modules/crm/comercial/atendimento': '@/modules/atendimento',
  '@/modules/crm/comercial/crm': '@/modules/crm',
  '@/modules/crm/comercial/vendas': '@/modules/vendas',
  '@/modules/crm/comercial/disparo': '@/modules/disparo',
  '@/modules/crm/comercial/indicadores': '@/modules/indicadores',
  '@/modules/crm/pos-venda': '@/modules/pos-venda',
  '@/modules/erp/financeiro': '@/modules/financeiro',
  '@/modules/erp/estoque': '@/modules/erp-lumber/estoque-erp',
  '@/modules/estoque': '@/modules/erp-lumber/estoque',
  '@/modules/erp/producao': '@/modules/erp-lumber/producao',
  '@/modules/erp/fornecedores': '@/modules/erp-lumber/fornecedores',
  '@/modules/erp/logistica': '@/modules/erp-lumber/logistica',
  '@/modules/precificacao': '@/modules/erp-lumber/precificacao',
  '@/modules/hr': '@/modules/erp-lumber/rh',
  '@/modules/parcerias/parceiros': '@/modules/parceiros',
  '@/modules/parcerias/indicacoes': '@/modules/indicacoes',
  '@/modules/sistema/configuracoes': '@/modules/configuracoes',
  '@/modules/sistema/integracoes': '@/modules/integracoes'
};

console.log('🚀 Iniciando reorganização de pastas - Fase 5...\n');

// 1. Criar pasta erp-lumber
const erpLumberDir = path.join(rootDir, 'src/modules/erp-lumber');
if (!fs.existsSync(erpLumberDir)) {
  fs.mkdirSync(erpLumberDir, { recursive: true });
  console.log('✅ Criada pasta erp-lumber/');
} else {
  console.log('ℹ️  Pasta erp-lumber/ já existe');
}

// 2. Mover pastas
console.log('\n📦 Movendo pastas...');
let movedCount = 0;
let skippedCount = 0;

for (const move of moves) {
  const fromPath = path.join(rootDir, move.from);
  const toPath = path.join(rootDir, move.to);
  
  if (fs.existsSync(fromPath)) {
    // Criar diretório pai se não existir
    const toDir = path.dirname(toPath);
    if (!fs.existsSync(toDir)) {
      fs.mkdirSync(toDir, { recursive: true });
    }
    
    // Verificar se destino já existe
    if (fs.existsSync(toPath)) {
      console.log(`  ⚠️  ${move.to} já existe - pulando`);
      skippedCount++;
      continue;
    }
    
    // Mover
    try {
      fs.renameSync(fromPath, toPath);
      console.log(`  ✅ ${move.from} → ${move.to}`);
      movedCount++;
    } catch (error) {
      console.log(`  ❌ Erro ao mover ${move.from}: ${error.message}`);
    }
  } else {
    console.log(`  ⚠️  ${move.from} não encontrado`);
    skippedCount++;
  }
}

console.log(`\n📊 Movimentações: ${movedCount} realizadas, ${skippedCount} puladas`);

// 3. Atualizar imports
console.log('\n🔄 Atualizando imports...');

function updateImportsInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let updated = false;
  
  // Ordenar por tamanho decrescente para evitar substituições parciais
  const sortedMappings = Object.entries(importMappings).sort((a, b) => b[0].length - a[0].length);
  
  for (const [oldPath, newPath] of sortedMappings) {
    const regex = new RegExp(oldPath.replace(/\//g, '\\/'), 'g');
    if (regex.test(content)) {
      content = content.replace(regex, newPath);
      updated = true;
    }
  }
  
  if (updated) {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  }
  return false;
}

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) {
    return;
  }
  
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    
    try {
      const stat = fs.statSync(filePath);
      
      if (stat.isDirectory()) {
        if (!file.includes('node_modules') && !file.includes('.git') && !file.includes('dist')) {
          walkDir(filePath, callback);
        }
      } else if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.jsx')) {
        callback(filePath);
      }
    } catch (error) {
      console.log(`  ⚠️  Erro ao processar ${filePath}: ${error.message}`);
    }
  }
}

let filesUpdated = 0;
walkDir(path.join(rootDir, 'src'), (filePath) => {
  if (updateImportsInFile(filePath)) {
    filesUpdated++;
  }
});

console.log(`  ✅ ${filesUpdated} arquivos atualizados`);

// 4. Limpar pastas vazias
console.log('\n🧹 Limpando pastas vazias...');
const emptyDirs = [
  'src/modules/crm/comercial',
  'src/modules/parcerias',
];

function isDirectoryEmpty(dirPath) {
  if (!fs.existsSync(dirPath)) return false;
  const files = fs.readdirSync(dirPath);
  return files.length === 0;
}

function removeEmptyDir(dirPath) {
  const fullPath = path.join(rootDir, dirPath);
  if (isDirectoryEmpty(fullPath)) {
    try {
      fs.rmdirSync(fullPath);
      console.log(`  ✅ Removida: ${dirPath}`);
      return true;
    } catch (e) {
      console.log(`  ⚠️  Erro ao remover ${dirPath}: ${e.message}`);
      return false;
    }
  } else if (fs.existsSync(fullPath)) {
    const files = fs.readdirSync(fullPath);
    console.log(`  ⚠️  ${dirPath} não está vazia (${files.length} itens: ${files.join(', ')})`);
    return false;
  }
  return false;
}

for (const dir of emptyDirs) {
  removeEmptyDir(dir);
}

// Tentar remover pasta crm se comercial foi removida
if (removeEmptyDir('src/modules/crm/comercial')) {
  removeEmptyDir('src/modules/crm');
}

// Tentar remover pasta erp se estiver vazia
removeEmptyDir('src/modules/erp');

console.log('\n✅ Reorganização concluída!');
console.log('\n📋 Próximos passos:');
console.log('  1. npx tsc --noEmit');
console.log('  2. npm run build');
console.log('  3. git add .');
console.log('  4. git commit -m "refactor: reorganize folder structure (Phase 5)"');
console.log('\n💡 Estrutura final esperada:');
console.log('  src/modules/');
console.log('    ├── atendimento/');
console.log('    ├── crm/');
console.log('    ├── vendas/');
console.log('    ├── disparo/');
console.log('    ├── indicadores/');
console.log('    ├── pos-venda/');
console.log('    ├── financeiro/');
console.log('    ├── parceiros/');
console.log('    ├── indicacoes/');
console.log('    ├── configuracoes/');
console.log('    ├── integracoes/');
console.log('    └── erp-lumber/');
console.log('        ├── estoque/');
console.log('        ├── estoque-erp/');
console.log('        ├── producao/');
console.log('        ├── fornecedores/');
console.log('        ├── logistica/');
console.log('        ├── precificacao/');
console.log('        └── rh/');
