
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
  // Skip the facade itself and the lumber implementation index which might mention crm
  if (file.includes('src\\modules\\crm\\index.tsx')) return; 
  if (file.includes('src/modules/crm/index.tsx')) return; 

  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Replace @/modules/crm/ with @/modules/lumber/crm/
  content = content.replace(/@\/modules\/crm\//g, '@/modules/lumber/crm/');
  
  // Replace @/modules/crm" with @/modules/lumber/crm" (no trailing slash)
  content = content.replace(/@\/modules\/crm"/g, '@/modules/lumber/crm"');
  content = content.replace(/@\/modules\/crm'/g, "@/modules/lumber/crm'");

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
    count++;
  }
});

console.log(`Total files updated: ${count}`);
