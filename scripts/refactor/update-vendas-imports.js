
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

const targetImport = '@/modules/vendas';
const newImport = '@/modules/lumber/vendas';

console.log('🚀 Atualizando imports de Vendas -> Lumber/Vendas...\n');

function updateImportsInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let updated = false;
  
  // Regex to match imports starting with @/modules/vendas
  // Explicitly avoid matching if it's already lumber/vendas (though regex logic handles it if careful)
  // We want to replace '@/modules/vendas' with '@/modules/lumber/vendas'
  // But NOT replace '@/modules/vendas/something' if it's already correct?
  // Actually, we moved EVERYTHING. So all references to @/modules/vendas should become @/modules/lumber/vendas
  
  const regex = /@\/modules\/vendas/g;
  
  if (regex.test(content)) {
    // Check if it's not already pointing to lumber (double replacement prevention)
    if (!content.includes('@/modules/lumber/vendas')) { 
        // This check is too simple, but for a global replace it is okay if we are careful.
        // Better: replace only if not preceded by 'lumber/'
    }
    
    // Safer regex: Look for @/modules/vendas that is NOT followed by something?
    // Actually, just replace all. If I run this once, it's fine.
    
    const newContent = content.replace(regex, newImport);
    
    if (newContent !== content) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        return true;
    }
  }
  return false;
}

function walkDir(dir, callback) {
  if (!fs.existsSync(dir)) return;
  
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      if (!file.includes('node_modules') && !file.includes('.git') && !file.includes('dist')) {
        walkDir(filePath, callback);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      callback(filePath);
    }
  }
}

let filesUpdated = 0;
walkDir(path.join(rootDir, 'src'), (filePath) => {
  if (updateImportsInFile(filePath)) {
    console.log(`Updated: ${filePath}`);
    filesUpdated++;
  }
});

console.log(`\n✅ ${filesUpdated} arquivos atualizados.`);
