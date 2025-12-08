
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
      if (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.json')) {
        arrayOfFiles.push(path.join(dirPath, "/", file));
      }
    }
  });
  return arrayOfFiles;
}

const files = getAllFiles(srcDir);
let count = 0;

const modules = [
  'atendimento',
  'configuracoes',
  'disparo',
  'home',
  'indicacoes',
  'sistema'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  modules.forEach(mod => {
    const regex1 = new RegExp(`@/modules/${mod}/`, 'g');
    const regex2 = new RegExp(`@/modules/${mod}"`, 'g');
    const regex3 = new RegExp(`@/modules/${mod}'`, 'g');
    
    content = content.replace(regex1, `@/modules/_base/${mod}/`);
    content = content.replace(regex2, `@/modules/_base/${mod}"`);
    content = content.replace(regex3, `@/modules/_base/${mod}'`);
  });

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
    count++;
  }
});

console.log(`Total files updated: ${count}`);
