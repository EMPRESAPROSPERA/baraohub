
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
  if (file.includes('src\\modules\\indicadores\\index.tsx')) return; 
  if (file.includes('src/modules/indicadores/index.tsx')) return; 
  if (file.includes('src\\modules\\parceiros\\index.tsx')) return; 
  if (file.includes('src/modules/parceiros/index.tsx')) return; 

  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Indicadores
  content = content.replace(/@\/modules\/indicadores\//g, '@/modules/lumber/indicadores/');
  content = content.replace(/@\/modules\/indicadores"/g, '@/modules/lumber/indicadores"');
  content = content.replace(/@\/modules\/indicadores'/g, "@/modules/lumber/indicadores'");

  // Parceiros
  content = content.replace(/@\/modules\/parceiros\//g, '@/modules/lumber/parceiros/');
  content = content.replace(/@\/modules\/parceiros"/g, '@/modules/lumber/parceiros"');
  content = content.replace(/@\/modules\/parceiros'/g, "@/modules/lumber/parceiros'");

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
    count++;
  }
});

console.log(`Total files updated: ${count}`);
