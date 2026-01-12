const fs = require('fs');
const path = 'd:/github/barao/baron-uni-nexus/_lab/sistemas-referencia/Divi/includes/builder-5/visual-builder/build/icon-library.js';

const content = fs.readFileSync(path, 'utf8');

// Icons we want
const targetIcons = [
    'divi/desktop',
    'divi/tablet',
    'divi/phone',
    'divi/mobile', // naming guess
    'divi/laptop', // naming guess
    'divi/save',
    'divi/settings',
    'divi/gear', // naming guess
    'divi/wireframe',
    'divi/view',
    'divi/search',
    'divi/zoom',
    'divi/plus', 
    'divi/add',
    'divi/trash',
    'divi/delete',
    'divi/layer', 
    'divi/layers',
    'divi/library',
    'divi/close',
    'divi/exit',
    'divi/expand',
    'divi/collapse'
];

// Helper to find variable name for a string
function findVarForString(str) {
    // Look for varname="string" or varname='string'
    // In minified code it might be: var a="string" or just a="string" or return "string" inside a function
    // The snippet showed: name:function(){return la} and typically la="divi/desktop" is defined somewhere.
    
    // Regex for: var X="str" or X="str"
    const regex = new RegExp(`([a-zA-Z0-9_$]+)=["']${str}["']`);
    const match = content.match(regex);
    if (match) return match[1];
    return null;
}

// Helper to find component var for name var
function findComponentVarForNameVar(nameVar) {
    // Structure: d.d(re,{component:function(){return ma},name:function(){return la}})
    // We look for name:function(){return nameVar} and capture component:function(){return COMP_VAR}
    
    // Regex: component:function\(\)\{return\s*([a-zA-Z0-9_$]+)\},name:function\(\)\{return\s*NAME_VAR\}
    // Or identifiable by proximity.
    
    // Note: The order of component and name in d.d({...}) might vary or be consistent.
    // In the snippet: {component:function(){return ma},name:function(){return la}}
    
    const regex1 = new RegExp(`component:function\\(\\)\\{return\\s*([a-zA-Z0-9_$]+)\\},name:function\\(\\)\\{return\\s*${nameVar}\\}`);
    const match1 = content.match(regex1);
    if (match1) return match1[1];
    
    const regex2 = new RegExp(`name:function\\(\\)\\{return\\s*${nameVar}\\},component:function\\(\\)\\{return\\s*([a-zA-Z0-9_$]+)\\}`);
    const match2 = content.match(regex2);
    if (match2) return match2[1];
    
    return null;
}

// Helper to extract SVG Body from Component Var
function extractSvgAndAttribs(compVar) {
    // Patterns: 
    // 1. ma=({color...})=>...
    // 2. ru=()=>...
    
    let startIdx = content.indexOf(`${compVar}=({`);
    if (startIdx === -1) {
        startIdx = content.indexOf(`${compVar}=()=>`);
    }
    
    if (startIdx === -1) return null;
    
    // Just grab a chunk after it
    const chunk = content.substring(startIdx, startIdx + 3000); // Increased buffer
    
    // Extract paths
    // Look for d:"..." 
    const paths = [];
    const dRegex = /d:"([^"]+)"/g;
    let match;
    while ((match = dRegex.exec(chunk)) !== null) {
        paths.push(match[1]);
    }
    
    // Extract viewbox if any
    const vbMatch = chunk.match(/viewBox:"([^"]+)"/);
    const viewBox = vbMatch ? vbMatch[1] : '0 0 24 24'; // Default guess
    
    return { paths, viewBox, chunkSnippet: chunk.substring(0, 100) + '...' };
}

    const output = [];
    
    targetIcons.forEach(iconName => {
        const nameVar = findVarForString(iconName);
        if (!nameVar) {
            output.push({ name: iconName, error: 'Variable not found' });
            return;
        }
        
        const compVar = findComponentVarForNameVar(nameVar);
        if (!compVar) {
            output.push({ name: iconName, error: 'Component variable not found', debug: nameVar });
            return;
        }
        
        const svgData = extractSvgAndAttribs(compVar);
        if (!svgData) {
             output.push({ name: iconName, error: 'SVG data not found', debug: compVar });
             return;
        }
        
        output.push({
            name: iconName,
            viewBox: svgData.viewBox,
            paths: svgData.paths
        });
    });

    fs.writeFileSync('src/core/modules/visual-builder/divi/extracted_icons.json', JSON.stringify(output, null, 2));
    console.log('Done writing to extracted_icons.json');

