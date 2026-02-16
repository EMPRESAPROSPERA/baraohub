
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://soaajmlthzewgdqlcwuj.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function verify() {
    console.log('🔍 Verifying Catalog <-> Species Link...');

    // 1. We need to find the product table name again just to be sure
    // But strictly, we expect it to be one of these, and we want to see its FKs.
    const tablesToCheck = ['mod_estoque_produto', 'catalog_items', 'products'];

    // Querying information_schema is hard via PostgREST if not exposed.
    // Instead, we can try to INSPECT via RPC if available, or just guess.
    // Actually, the previous migration standardized the species table, but maybe NOT the product table yet?
    // Let's check if we can join them.

    // Try to fetch a catalog item that SHOULD have a species_id.
    // We'll select from the VIEW which we know works.
    // We need to know the view name for products. 
    // In supabase-tables.ts it was 'CATALOG_ITEMS_PHYSICAL': 'mod_stock.catalog_items'

    console.log('1. Checking Foreign Key via Inference...');

    // We'll try to join via the standard Supabase client syntax
    // If the relationship exists, Supabase PostgREST should verify it.

    const { data, error } = await supabase
        .from('mod_stock.catalog_items') // Assuming this is the physical table
        .select(`
      id, 
      name, 
      species_id,
      mod_stock.species_catalog ( id, popular_name )
    `)
        .not('species_id', 'is', null)
        .limit(1);

    if (error) {
        console.error('❌ Error checking link:', error.message);
        console.log('   Possible reasons:');
        console.log('   1. The physical table mod_stock.catalog_items does not exist?');
        console.log('   2. The Foreign Key does not exist, so PostgREST cannot join.');
        console.log('   3. The table name is different (e.g. public.mod_estoque_produto).');

        // Let's try checking public.mod_estoque_produto just in case
        console.log('   -> Retrying with public.mod_estoque_produto...');
        const { data: data2, error: error2 } = await supabase
            .from('mod_estoque_produto')
            .select(`
            id,
            species_id,
            mod_stock.species_catalog ( id, popular_name )
        `)
            .not('species_id', 'is', null)
            .limit(1);

        if (error2) {
            console.error('   ❌ Retry failed too:', error2.message);
        } else {
            console.log('   ✅ Retry success! The table is still "mod_estoque_produto" in public.');
            console.log('      Link seems active:', data2);
        }
    } else {
        console.log('✅ Link Verified! Successfully joined catalog_items -> species_catalog.');
        console.log('   Sample:', data);
    }
}

verify();
