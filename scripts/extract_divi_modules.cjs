const fs = require('fs');
const path = require('path');

const METADATA_FILE = path.join(__dirname, '../_lab/sistemas-referencia/Divi/includes/builder-5/server/_all_modules_metadata.php');
const DEFAULTS_FILE = path.join(__dirname, '../_lab/sistemas-referencia/Divi/includes/builder-5/server/_all_modules_default_render_attributes.php');
const OUTPUT_FILE = path.join(__dirname, '../src/lib/divi/module-metadata.json');

// Ensure output directory
const outputDir = path.dirname(OUTPUT_FILE);
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// Lexer
function tokenize(str) {
    const tokens = [];
    let i = 0;
    while (i < str.length) {
        const char = str[i];

        if (/\s/.test(char)) {
            i++;
            continue;
        }

        if (char === '[') {
            tokens.push({ type: 'LBRACKET' });
            i++;
        } else if (char === ']') {
            tokens.push({ type: 'RBRACKET' });
            i++;
        } else if (char === ',') {
            tokens.push({ type: 'COMMA' });
            i++;
        } else if (char === '=' && str[i+1] === '>') {
            tokens.push({ type: 'ARROW' });
            i += 2;
        } else if (char === "'") {
            let value = '';
            i++;
            while (i < str.length) {
                if (str[i] === "'") {
                    if (str[i-1] === '\\' && str[i-2] !== '\\') {
                        value = value.slice(0, -1) + "'";
                    } else {
                        break;
                    }
                } else {
                    value += str[i];
                }
                i++;
            }
            tokens.push({ type: 'STRING', value });
            i++;
        } else if (char === '"') { // Support double quotes
            let value = '';
            i++;
            while (i < str.length) {
                if (str[i] === '"') {
                    if (str[i-1] === '\\' && str[i-2] !== '\\') {
                        value = value.slice(0, -1) + '"';
                    } else {
                        break;
                    }
                } else {
                    value += str[i];
                }
                i++;
            }
            tokens.push({ type: 'STRING', value });
            i++;
        } else if (/\d/.test(char) || char === '-') {
            let value = char;
            i++;
            while (i < str.length && /[\d\.]/.test(str[i])) {
                value += str[i];
                i++;
            }
            tokens.push({ type: 'NUMBER', value: parseFloat(value) });
        } else if (str.substring(i, i+4) === 'true') {
            tokens.push({ type: 'BOOLEAN', value: true });
            i += 4;
        } else if (str.substring(i, i+5) === 'false') {
            tokens.push({ type: 'BOOLEAN', value: false });
            i += 5;
        } else if (str.substring(i, i+4) === 'null') {
            tokens.push({ type: 'NULL', value: null });
            i += 4;
        } else if (str.substring(i, i+6).toLowerCase() === 'return') {
            i += 6;
        } else if (str.substring(i, i+5) === '<?php') {
            i += 5;
        } else if (char === ';') {
            i++;
        } else {
            if (char === '/' && str[i+1] === '/') {
                while(i < str.length && str[i] !== '\n') i++;
            } else {
                i++;
            }
        }
    }
    return tokens;
}

// Parser
function parse(tokens) {
    let current = 0;
    function walk() {
        let token = tokens[current];
        if (!token) return undefined;
        if (token.type === 'STRING') { current++; return token.value; }
        if (token.type === 'NUMBER') { current++; return token.value; }
        if (token.type === 'BOOLEAN') { current++; return token.value; }
        if (token.type === 'NULL') { current++; return null; }
        if (token.type === 'LBRACKET') {
            current++;
            if (tokens[current].type === 'RBRACKET') { current++; return {}; }
            let isObject = false;
            let lookahead = current;
            if (tokens[lookahead].type === 'STRING' || tokens[lookahead].type === 'NUMBER') {
                if (tokens[lookahead+1] && tokens[lookahead+1].type === 'ARROW') isObject = true;
            }
            if (isObject) {
                const obj = {};
                while (tokens[current].type !== 'RBRACKET') {
                    let key = walk();
                    if (tokens[current].type !== 'ARROW') throw new Error(`Expected ARROW at ${current}`);
                    current++;
                    obj[key] = walk();
                    if (tokens[current].type === 'COMMA') current++;
                }
                current++;
                return obj;
            } else {
                const arr = [];
                while (tokens[current].type !== 'RBRACKET') {
                    arr.push(walk());
                    if (tokens[current].type === 'COMMA') current++;
                }
                current++;
                return arr;
            }
        }
        throw new Error(`Unknown token: ${token.type}`);
    }
    return walk();
}

function processFile(filePath) {
    if (!fs.existsSync(filePath)) {
        console.warn(`File not found: ${filePath}`);
        return {};
    }
    console.log(`Processing ${filePath}...`);
    const content = fs.readFileSync(filePath, 'utf8');
    const tokens = tokenize(content);
    return parse(tokens);
}

try {
    const metadata = processFile(METADATA_FILE);
    const defaults = processFile(DEFAULTS_FILE);

    console.log('Merging data...');
    // Merge defaults into metadata
    for (const key in metadata) {
        if (defaults[key]) {
            metadata[key].defaultAttrs = defaults[key];
        }
    }

    const json = JSON.stringify(metadata, null, 2);
    fs.writeFileSync(OUTPUT_FILE, json);
    console.log(`Successfully extracted and merged ${Object.keys(metadata).length} modules.`);
} catch (e) {
    console.error('Extraction failed:', e);
    process.exit(1);
}
