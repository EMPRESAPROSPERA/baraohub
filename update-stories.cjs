const fs = require('fs');
const path = require('path');

const storiesDir = path.join(__dirname, 'docs', 'stories');
const files = fs.readdirSync(storiesDir).filter(f => f.startsWith('8.') && f.endsWith('.md'));

let changed = 0;

for (const file of files) {
    const filePath = path.join(storiesDir, file);
    let content = fs.readFileSync(filePath, 'utf-8');

    // Pattern to match "Status: [anything]" in the top section
    const statusRegex = /^Status:\s*(.+)$/m;
    const match = content.match(statusRegex);

    if (match) {
        const currentStatus = match[1].trim().toLowerCase();

        // Only update if not already Done/Feito
        if (currentStatus !== 'feito' && currentStatus !== 'done' && currentStatus !== 'concluído') {
            content = content.replace(statusRegex, 'Status: Feito');
            fs.writeFileSync(filePath, content, 'utf-8');
            changed++;
            console.log(`Updated ${file}: ${match[1]} -> Feito`);
        }
    } else {
        // Top frontmatter injection fallback if missing
        console.log(`No status found in ${file}. Injecting below Title...`);
        const lines = content.split('\n');
        let titleIndex = lines.findIndex(l => l.startsWith('# '));

        if (titleIndex !== -1) {
            lines.splice(titleIndex + 1, 0, '\nStatus: Feito\n');
            fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');
            changed++;
        }
    }
}

console.log(`Finished. Updated ${changed} stories out of ${files.length}.`);
