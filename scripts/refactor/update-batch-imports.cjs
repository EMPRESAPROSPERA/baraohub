
const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '../../');
const srcDir = path.join(projectRoot, 'src');

function getAllFiles(dirPath, arrayOfFiles) {
  const files = fs.readdirSync(dirPath);
  arrayOfFiles = arrayOfFiles || [];
  files.forEach(function(file) {
    if (fs.statSync(dirPath + "/" + file).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git') {
        arrayOfFiles = getAllFiles(dirPath + "/" + file, arrayOfFiles);
      }
    } else {
      if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        arrayOfFiles.push(path.join(dirPath, "/", file));
      }
    }
  });
  return arrayOfFiles;
}

const files = getAllFiles(srcDir);
let count = 0;

files.forEach(file => {
  if (file.includes('src\\modules\\pos-venda\\index.tsx')) return; 
  if (file.includes('src/modules/pos-venda/index.tsx')) return; 
  if (file.includes('src\\modules\\gestao\\index.tsx')) return; 
  if (file.includes('src/modules/gestao/index.tsx')) return; 
  if (file.includes('src\\modules\\integracoes\\index.tsx')) return; 
  if (file.includes('src/modules/integracoes/index.tsx')) return; 

  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Pos-Venda
  content = content.replace(/@\/modules\/pos-venda\//g, '@/modules/lumber/pos-venda/');
  content = content.replace(/@\/modules\/pos-venda"/g, '@/modules/lumber/pos-venda"');
  content = content.replace(/@\/modules\/pos-venda'/g, "@/modules/lumber/pos-venda'");

  // Gestao
  content = content.replace(/@\/modules\/gestao\//g, '@/modules/lumber/gestao/');
  content = content.replace(/@\/modules\/gestao"/g, '@/modules/lumber/gestao"');
  content = content.replace(/@\/modules\/gestao'/g, "@/modules/lumber/gestao'");

  // Integracoes
  content = content.replace(/@\/modules\/integracoes\//g, '@/modules/lumber/integracoes/');
  content = content.replace(/@\/modules\/integracoes"/g, '@/modules/lumber/integracoes"');
  content = content.replace(/@\/modules\/integracoes'/g, "@/modules/lumber/integracoes'");

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
    count++;
  }
});

console.log(`Total files updated: ${count}`);
