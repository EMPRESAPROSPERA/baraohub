const fs = require('fs');
const path = require('path');

// Read the raw output from the previous step
// Note: You'll need to point this to the actual file location or paste the data here if running locally
// For this environment, I will assume we read the JSON from a local file I'll create with the data.
const rawDataPath = process.argv[2];

if (!rawDataPath) {
    console.error("Please provide the path to the raw JSON data file.");
    process.exit(1);
}

const rawContent = fs.readFileSync(rawDataPath, 'utf8');

// The file might be a JSON string itself (double encoded)
let contentToParse = rawContent;
try {
    if (rawContent.trim().startsWith('"')) {
        contentToParse = JSON.parse(rawContent);
    }
} catch (e) {
    // ignore
}

const jsonStartIndex = contentToParse.indexOf('[');
const jsonEndIndex = contentToParse.lastIndexOf(']') + 1;
const jsonString = contentToParse.substring(jsonStartIndex, jsonEndIndex);
const jsonData = JSON.parse(jsonString);

const items = jsonData.map(item => ({
    id: item.id,
    name: (item.name || '').replace(/[\r\n]+/g, ' ').trim(),
    dims: (item.legacy_dims || '').replace(/[\r\n]+/g, ' ').trim(),
    specs: (item.legacy_specs || '').replace(/[\r\n]+/g, ' ').trim()
}));

console.log(JSON.stringify(items, null, 2));

const updates = [];
const report = [];

function parseDimensions(dimsStr) {
    if (!dimsStr) return null;
    // Common formats: "17x21", "2 x 5 x 3,00", "06 a 08 cm x 2,50 m"

    // Normalize
    let s = dimsStr.toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');

    // 1. "17x21" (Pregos/simple)
    const matchSimple = s.match(/^([\d\.]+)x([\d\.]+)$/);
    if (matchSimple) return { w: parseFloat(matchSimple[1]), l: parseFloat(matchSimple[2]) };

    // 2. "2x5x3.00" (Wood)
    const match3D = s.match(/^([\d\.]+)x([\d\.]+)x([\d\.]+)$/);
    if (match3D) return { w: parseFloat(match3D[1]), h: parseFloat(match3D[2]), l: parseFloat(match3D[3]) };

    return null;
}

jsonData.forEach(item => {
    let proposed = {
        inventory_type: 'UNITARY', // Default
        uom: 'UN',
        width: null,
        thickness: null,
        length: null,
        reason: 'Default'
    };

    const name = item.name.toLowerCase();
    const sku = item.sku.toUpperCase();
    const legDims = item.legacy_dims ? item.legacy_dims.toLowerCase() : '';

    // --- RULES ---

    // 1. EUCALIPTO (Round Wood)
    if (sku.startsWith('EUCALI') || name.includes('eucalipto')) {
        proposed.inventory_type = 'DIMENSIONAL';
        proposed.uom = 'M'; // Often sold by length? Or Piece? Let's assume Unit for now but Dimensional physics.

        // Parse "18 a 20 cm x 3,50 m"
        // Heuristic: Extract first number set as diameter range, last number as length
        const diameterMatch = legDims.match(/(\d+)\s*a\s*(\d+)/); // 18 a 20
        const lengthMatch = legDims.match(/x\s*([\d\.,]+)\s*m/); // x 3,50 m

        if (diameterMatch) {
            const d1 = parseFloat(diameterMatch[1]);
            const d2 = parseFloat(diameterMatch[2]);
            const avgCm = (d1 + d2) / 2;
            proposed.width = avgCm * 10; // to mm
            proposed.thickness = avgCm * 10; // Round, so W=T
        }

        // Validation with existing columns if parsing failed
        if (!proposed.width && item.width) {
            // Assume existing width is CM
            proposed.width = parseFloat(item.width) * 10;
            proposed.thickness = item.height ? parseFloat(item.height) * 10 : proposed.width;
        }

        if (lengthMatch) {
            proposed.length = parseFloat(lengthMatch[1].replace(',', '.')) * 1000;
        } else if (item.length) {
            // If item.length is like "350", is it cm? "3.5m" = 350cm.
            // If item.length is "500", likely cm.
            proposed.length = parseFloat(item.length) * 10; // 350cm -> 3500mm
        }
        proposed.reason = 'Eucalipto Heuristic';
    }

    // 2. SAWN WOOD (Viga, Caibro, Ripa, Prancha)
    else if (['VIGA', 'CAIBRO', 'RIPA', 'PRANCH', 'SARRAF', 'PONTAL'].some(k => sku.startsWith(k))) {
        proposed.inventory_type = 'DIMENSIONAL';
        proposed.uom = 'M'; // Linear meters usually for pricing, or UN/PC

        // Legacy Dims: "2 x 5 x 3,00" (cm x cm x m)
        // Or "17 x 24 x 2.80"

        // Try parsing legacy first
        const parts = legDims.replace(/[^\d.,x]/g, '').split('x');
        if (parts.length === 3) {
            // Assume W x H x L(m)
            let w = parseFloat(parts[0].replace(',', '.'));
            let h = parseFloat(parts[1].replace(',', '.'));
            let l = parseFloat(parts[2].replace(',', '.'));

            // Heuristic checking
            if (l < 10) l = l * 1000; // 3.00 -> 3000
            else if (l < 1000) l = l * 10; // 300 -> 3000

            proposed.width = w * 10; // cm to mm
            proposed.thickness = h * 10; // cm to mm
            proposed.length = l;
        } else {
            // Fallback to columns
            if (item.width) proposed.width = parseFloat(item.width) * 10; // 5 -> 50mm
            if (item.height) proposed.thickness = parseFloat(item.height) * 10; // 7 -> 70mm
            if (item.length) {
                let l = parseFloat(item.length);
                if (l < 20) l = l * 100; // 3m -> 300cm ?? Unsure.
                else l = l * 10; // 300cm -> 3000mm
                proposed.length = l;
            }
        }
        proposed.reason = 'Sawn Wood Heuristic';
    }

    // 3. PREGOS (Nails)
    else if (sku.startsWith('PREGO')) {
        proposed.inventory_type = 'UNITARY';
        proposed.uom = 'KG';
        // "17 x 21" -> Width=17 (Jauge), Length=21 (Ligne) - PRESERVE AS IS integers?
        // User said: "Para saber o tamanho de um prego: SELECT width, length"
        // User said: "não existem cm ou m, apenas mm". But Nails use Jauge/Paris. 
        // User said: "Converta para mm ou documente". 
        // Let's keep raw integer values 17 and 21 but store in W/L.

        let match = legDims.match(/(\d+)\s*x\s*(\d+)/);
        if (match) {
            proposed.width = parseFloat(match[1]);
            proposed.length = parseFloat(match[2]);
        } else if (item.width && item.height) {
            // Sometimes stored in H instead of L
            proposed.width = parseFloat(item.width);
            proposed.length = parseFloat(item.height) > parseFloat(item.width) ? parseFloat(item.height) : parseFloat(item.length);
        }
        proposed.reason = 'Nail Heuristic';
    }

    // 4. FURNITURE (Moveis)
    else if (sku.startsWith('MOV')) {
        proposed.inventory_type = 'UNITARY';
        proposed.uom = 'UN';
        // Dimensions for furniture are specs, not inventory controllers usually.
        // But let's try to extract matching "1.20x0.80"
        let match = legDims.match(/([\d\.]+)\s*x\s*([\d\.]+)/);
        if (match) {
            proposed.width = parseFloat(match[1]) * 1000; // m to mm
            proposed.length = parseFloat(match[2]) * 1000;
        }
        proposed.reason = 'Furniture Heuristic';
    }

    // Generate Update SQL
    if (proposed.inventory_type) {
        let sql = `UPDATE mod_stock.catalog_items SET inventory_type = '${proposed.inventory_type}', uom = '${proposed.uom}'`;

        if (proposed.width) sql += `, width = ${Math.round(proposed.width)}`;
        if (proposed.thickness) sql += `, thickness = ${Math.round(proposed.thickness)}`;
        else if (proposed.inventory_type === 'UNITARY' && proposed.length) {
            // For Unitary, sometimes 'length' is used (Nails). 
        }

        // For Dimensional, Length goes to child table? No, we are cleaning the Catalog Definition.
        // Catalog only holds Base w/h. Length is 0 or NULL for dimensional catalog items usually?
        // Wait, "Viga Garapeira" is the product. Accessing "Viga 3m" is stock.
        // So for catalog_items, length should be NULL for dimensional?
        // User said: "Viga Garapeira 5x10" -> W=50, H=100. Length=NULL. 

        if (proposed.inventory_type === 'DIMENSIONAL') {
            sql += `, length = NULL`;
        } else {
            if (proposed.length) sql += `, length = ${Math.round(proposed.length)}`;
        }

        sql += ` WHERE id = '${item.id}';`;
        updates.push(sql);

        report.push({
            name: item.name,
            sku: item.sku,
            old: item.legacy_dims,
            type: proposed.inventory_type,
            w: proposed.width,
            t: proposed.thickness,
            l: proposed.length
        });
    }
});

// Output Reports
const sqlContent = updates.join('\n');
const mdReport = `| SKU | Name | Legacy | Type | W (mm) | T (mm) | L (mm) |
|---|---|---|---|---|---|---|
` + report.slice(0, 50).map(r => `| ${r.sku} | ${r.name.substring(0, 20)} | ${r.old} | ${r.type} | ${r.w} | ${r.t} | ${r.l} |`).join('\n');

fs.writeFileSync(path.join(__dirname, '20260208000000_restructure_stock.sql'), sqlContent);
console.log(mdReport);
