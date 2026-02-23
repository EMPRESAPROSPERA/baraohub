const fs = require('fs');
const path = require('path');

const storiesDir = path.join(__dirname, 'docs', 'stories');
const files = fs.readdirSync(storiesDir).filter(f => f.startsWith('8.') && f.endsWith('.md'));

console.log(`Checking ${files.length} Epic 8 stories...`);

let pending = [];

for (const file of files) {
    const content = fs.readFileSync(path.join(storiesDir, file), 'utf-8');
    if (!content.includes('Status: Done') && !content.includes('Status: Feito')) {
        // Only capture the first 5 lines to see current status
        const lines = content.split('\n').map(l => l.trim());
        const titleMatch = lines.find(l => l.startsWith('# '));
        const statusMatch = lines.find(l => l.toLowerCase().startsWith('status:'));

        pending.push({
            file,
            title: titleMatch ? titleMatch.replace('# ', '') : 'Unknown',
            status: statusMatch ? statusMatch.replace(/status:\s*/i, '') : 'Unknown'
        });
    }
}

console.log(`Found ${pending.length} pending stories:`);
pending.forEach(p => {
    console.log(`- ${p.file} | ${p.title} | ${p.status}`);
});
