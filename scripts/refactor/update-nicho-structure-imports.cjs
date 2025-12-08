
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

files.forEach(file => {
  // Skip this script
  
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Pattern: @/modules/lumber -> @/modules/nicho/madereira/modulo
  content = content.replace(/@\/modules\/lumber\//g, '@/modules/nicho/madereira/modulo/');
  content = content.replace(/@\/modules\/lumber"/g, '@/modules/nicho/madereira/modulo"');
  content = content.replace(/@\/modules\/lumber'/g, "@/modules/nicho/madereira/modulo'");
  
  // Also fix previously migrated "niches" if any (though I didn't verify script run)
  content = content.replace(/@\/niches\/lumber\//g, '@/modules/nicho/madereira/modulo/');
  content = content.replace(/@\/niches\/lumber"/g, '@/modules/nicho/madereira/modulo"');

  // Broker
  content = content.replace(/@\/modules\/broker\//g, '@/modules/nicho/corretora/modulo/');
  content = content.replace(/@\/modules\/broker"/g, '@/modules/nicho/corretora/modulo"');
  content = content.replace(/@\/modules\/broker'/g, "@/modules/nicho/corretora/modulo'");

  // ERP-Lumber -> Madereira/Modulo
  content = content.replace(/@\/modules\/erp-lumber\//g, '@/modules/nicho/madereira/modulo/');
  content = content.replace(/@\/modules\/erp-lumber"/g, '@/modules/nicho/madereira/modulo"');
  content = content.replace(/@\/modules\/erp-lumber'/g, "@/modules/nicho/madereira/modulo'");

  // Fix potential double "modulo/modulo" if any (sanity check)
  // No, regex is specific.

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated: ${file}`);
    count++;
  }
});

console.log(`Total files updated: ${count}`);
