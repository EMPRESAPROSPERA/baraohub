
import { createClient } from '@supabase/supabase-js';

import path from 'path';

// Load environment variables from .env.local manually to avoid dotenv dependency
import fs from 'fs';

const envPath = path.join(process.cwd(), '.env.development');
const envConfig: Record<string, string> = {};

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, { encoding: 'utf-8' });
  envContent.split('\n').forEach(line => {
    const [key, ...values] = line.split('=');
    if (key && values.length > 0) {
      envConfig[key.trim()] = values.join('=').trim().replace(/^["']|["']$/g, '');
    }
  });
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || envConfig.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || envConfig.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function auditProduct(productId: string) {
  console.log(`Auditing Product ID: ${productId}`);

  // 1. Check Product exists
  const { data: product, error: prodError } = await supabase
    .from('vw_mod_stock_catalog_items')
    .select('id, name')
    .eq('id', productId)
    .single();

  if (prodError) {
    console.error('Error fetching product:', prodError);
    // Try without schema prefix if it fails (view vs table)
    const { data: product2, error: prodError2 } = await supabase
        .from('catalog_items') // trying alias/public view
        .select('id, name')
        .eq('id', productId)
        .single();
        
     if (prodError2) {
         console.error('Error fetching product (retry):', prodError2);
         return;
     }
     console.log('Product Found (Retry):', product2);
  } else {
      console.log('Product Found:', product);
  }

  // 2. Check DOF Items link
  console.log('Checking DOF Items link...');
  const { data: dofItems, error: dofError } = await supabase
    .from('mod_stock.dof_items')
    .select('product_id, dof_lote_id')
    .eq('product_id', productId);

  if (dofError) {
    console.error('Error fetching dof_items:', dofError);
  } else {
    console.log(`Found ${dofItems.length} DOF Item links.`);
    console.log(dofItems);

    if (dofItems.length > 0) {
        // 3. Check DOF Lotes
        const loteIds = dofItems.map(d => d.dof_lote_id);
        console.log('Checking DOF Lotes:', loteIds);
        
        const { data: lotes, error: lotesError } = await supabase
            .from('mod_stock.dof_lotes')
            .select('id, dof_number')
            .in('id', loteIds);
            
        if (lotesError) {
            console.error('Error fetching DOF Lotes:', lotesError);
        } else {
            console.log('DOF Lotes Found:', lotes);
        }
    }
  }
}

// Run for the Caibro ID from previous context or generic search
const CAIBRO_ID = 'cb707ecc-67c4-44bf-b355-fb68dac82e45';

async function main() {
    // 2. Find ANY product with DOF
    console.log('Searching for any product with DOF linkage in vw_mod_stock_dof_items...');

    const { data: dofItem, error: dofViewError } = await supabase
      .from('vw_mod_stock_dof_items')
      .select('*')
      .limit(1)
      .maybeSingle(); // Use maybeSingle to avoid throw if 0 rows

    if (dofItem) {
        console.log('Found a product with DOF linkage:', dofItem);
        auditProduct(dofItem.product_id);
    } else {
        // If view fails or is empty, try raw table query if possible or fallback
        if (dofViewError) console.error('Error querying view:', dofViewError);
        console.log('No item found in vw_mod_stock_dof_items. Trying auditProduct with hardcoded ID anyway just in case.');
        auditProduct(CAIBRO_ID); 
    }
}

main();

