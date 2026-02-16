const fs = require('fs');
const path = require('path');

const rawDataPath = "C:/Users/Gabriel Cazula/.gemini/antigravity/brain/186f94cf-10b2-4f74-b971-705e7b1337f6/.system_generated/steps/75/output.txt";
const outputSqlPath = path.join(__dirname, '20260208000000_restructure_stock_v2.sql');

const keywordsDimensional = [
    'tabua', 'viga', 'prancha', 'sarrafo', 'pontalete', 'deck', 'assoalho', 'forro',
    'rodape', 'vista', 'batente', 'eucalipto', 'pinus', 'cambara', 'cedrinho',
    'ripa', 'caibro', 'tora', 'bolacha', 'prancheta'
];

const keywordsUnitary = [
    'porta', 'fechadura', 'verniz', 'prego', 'dobradiça', 'mesa', 'cadeira',
    'banco', 'aparador', 'adega', 'armario', 'balanco', 'banqueta', 'biombo',
    'cachepot', 'caixa', 'cama', 'carretel', 'cavalete', 'centro', 'comoda',
    'concha', 'criado', 'cristaleira', 'escada', 'espelho', 'estante', 'floreira',
    'gabinete', 'gancho', 'gaveteiro', 'guarda', 'ilha', 'jogo', 'luminaria',
    'lustre', 'moldura', 'nicho', 'painel', 'pergolado', 'peseira', 'pia',
    'poltrona', 'prateleira', 'quadro', 'rack', 'recamier', 'suporte', 'tampo',
    'trelica', 'tronco', 'arame', 'bucha', 'cola', 'seladora', 'thinner', 'verniz'
];

function parseDimensionsFromName(name) {
    name = name.toLowerCase().replace(/,/g, '.');

    // Pattern: "30cm"
    const cmMatch = name.match(/(\d+(?:\.\d+)?)\s*cm/);
    if (cmMatch) {
        return { w: parseFloat(cmMatch[1]) * 10, uom: 'M' }; // Convert cm to mm
    }

    // Pattern: "15x15" (often cm)
    const dimMatch = name.match(/(\d+(?:\.\d+)?)\s*[x]\s*(\d+(?:\.\d+)?)/);
    if (dimMatch) {
        // Assume cm for wood items if numbers are small (<100)
        let v1 = parseFloat(dimMatch[1]);
        let v2 = parseFloat(dimMatch[2]);
        if (v1 < 100 && v2 < 100) {
            return { w: v1 * 10, t: v2 * 10, uom: 'M' };
        }
        return { w: v1, t: v2, uom: 'M' }; // Assume mm if large?
    }

    return null;
}

function parseLegacyDims(dimsStr) {
    if (!dimsStr) return null;
    let s = dimsStr.toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');

    // 3D: 2x5x3.00 (Thickness x Width x Length usually for wood, or WxTxL)
    // Wood convention often: Thickness(cm/in) x Width(cm/in) x Length(m)
    // But data shows: "1.50x0.40x0.80" for Furniture -> L x W x H.

    // Let's try to detect if it's furniture or wood based on classification first.
    return { raw: s };
}

try {
    const rawContent = fs.readFileSync(rawDataPath, 'utf8');
    let contentToParse = rawContent;
    if (rawContent.trim().startsWith('"')) {
        try { contentToParse = JSON.parse(rawContent); } catch (e) { }
    }

    const jsonStartIndex = contentToParse.indexOf('[');
    const jsonEndIndex = contentToParse.lastIndexOf(']') + 1;
    const jsonData = JSON.parse(contentToParse.substring(jsonStartIndex, jsonEndIndex));

    let sqlStatements = "";

    jsonData.forEach(item => {
        const name = (item.name || '').toLowerCase();
        const legacyDims = item.legacy_dims;

        let type = 'UNITARY';
        let uom = 'UN';
        let width = null;
        let thickness = null;
        let length = null;

        // Classification
        const isDimensional = keywordsDimensional.some(k => name.includes(k));
        const isUnitary = keywordsUnitary.some(k => name.includes(k));

        if (isDimensional && !isUnitary) {
            type = 'DIMENSIONAL';
            uom = 'M'; // Default to Linear Meter
        } else if (name.includes('assoalho') || name.includes('forro') || name.includes('deck')) {
            type = 'DIMENSIONAL';
            uom = 'M2'; // Area items
        }

        // Dimension Inference
        // 1. Try Legacy Dims first
        if (legacyDims) {
            let s = legacyDims.toLowerCase().replace(/,/g, '.').replace(/\s+/g, '');

            if (type === 'DIMENSIONAL') {
                // Wood patterns
                // "2x5x3.00" -> T(cm) x W(cm) x L(m) ?? Or W x T x L?
                // Common input: "5x10" -> 50mm x 100mm.
                const match3 = s.match(/^([\d\.]+)x([\d\.]+)x([\d\.]+)$/);
                const match2 = s.match(/^([\d\.]+)x([\d\.]+)$/);

                if (match3) {
                    // Ambiguous. Usually smaller is thickness.
                    const vals = [parseFloat(match3[1]), parseFloat(match3[2]), parseFloat(match3[3])].sort((a, b) => a - b);
                    // Assumption: Smallest is Thickness, Middle is Width, Largest is Length
                    // BUT length is usually meters in input string like "3.00".
                    // Let's assume input is mixed units. 
                    // If one value is small (<10) and one is large (>100), maybe m and cm?
                    // Safe bet: Don't set Length for stock items unless it's a specific piece.
                    // Usually catalog items define profile (WxT).

                    // Specific heuristic for "Eucalipto": Diameter x Length?
                    if (name.includes('eucalipto')) {
                        // often "14x16" means 14cm to 16cm diameter?
                    } else {
                        // Sawn wood
                        thickness = parseFloat(match3[1]); // take first two as profile?
                        width = parseFloat(match3[2]);
                        // Ignore 3rd as length?
                    }
                } else if (match2) {
                    // "5x10" -> 5cm x 10cm -> 50mm x 100mm
                    // Check magnitude. If < 100, likely cm.
                    let v1 = parseFloat(match2[1]);
                    let v2 = parseFloat(match2[2]);

                    if (v1 < 100) v1 *= 10;
                    if (v2 < 100) v2 *= 10;

                    // standardize: smaller = thickness
                    thickness = Math.min(v1, v2);
                    width = Math.max(v1, v2);
                }
            } else {
                // UNITARY (Furniture)
                // "0.80x0.40" -> W x L (or D) in meters? -> 800mm x 400mm
                const match = s.match(/([\d\.]+)x([\d\.]+)(?:x([\d\.]+))?/);
                if (match) {
                    let v1 = parseFloat(match[1]);
                    let v2 = parseFloat(match[2]);
                    // Assume meters if small (< 3.0)
                    if (v1 < 10) v1 *= 1000;
                    if (v2 < 10) v2 *= 1000;

                    width = v1;
                    length = v2; // Depth/Length
                }
            }
        }

        // 1.5 Try Legacy Specs if dims are missing
        if (!width && !thickness && item.legacy_specs) {
            const specs = item.legacy_specs.toLowerCase().replace(/,/g, '.');
            // Look for pattern "15x15", "30cm", etc inside specs
            // Often specs contain "mad. de demolição", "peroba", but maybe dims too.
            const dimMatch = specs.match(/(\d+(?:\.\d+)?)\s*[x]\s*(\d+(?:\.\d+)?)/);
            if (dimMatch && type === 'DIMENSIONAL') {
                let v1 = parseFloat(dimMatch[1]);
                let v2 = parseFloat(dimMatch[2]);
                if (v1 < 100) v1 *= 10;
                if (v2 < 100) v2 *= 10;
                thickness = Math.min(v1, v2);
                width = Math.max(v1, v2);
            }
        }

        // 2. Try Name Inference if dimensions still missing and is Dimensional
        if (type === 'DIMENSIONAL' && (width == null || thickness == null)) {
            const inferred = parseDimensionsFromName(name);
            if (inferred) {
                if (inferred.w) width = inferred.w;
                if (inferred.t) thickness = inferred.t;
                // If only width found (e.g. "Tabua 30cm"), thickness might be standard (e.g. 20mm) or null.
            }
        }

        // Special cleanup
        if (name.includes('prego') || name.includes('arame')) {
            uom = 'KG';
            // Extract size for Prego? "17x21". 
            if (legacyDims) {
                const parts = legacyDims.split('x');
                if (parts.length === 2) {
                    width = parseFloat(parts[0]); // gauge?
                    length = parseFloat(parts[1]); // length?
                }
            }
        }

        // Generate SQL
        let setClause = `inventory_type = '${type}', uom = '${uom}'`;
        if (width) setClause += `, width = ${width}`;
        if (thickness) setClause += `, thickness = ${thickness}`;
        if (length) setClause += `, length = ${length}`;
        // Ensure we clear previous messy string dims if we are setting new structure, 
        // but maybe keep legacy columns for reference in query, but not in update.
        // The user wants "preencher corretamente".

        sqlStatements += `UPDATE mod_stock.catalog_items SET ${setClause} WHERE id = '${item.id}';\n`;
    });

    fs.writeFileSync(outputSqlPath, sqlStatements);
    console.log(`Generated SQL at ${outputSqlPath}`);

} catch (err) {
    console.error("Error:", err);
}
