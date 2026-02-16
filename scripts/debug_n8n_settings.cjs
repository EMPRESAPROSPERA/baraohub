
const { createClient } = require('@supabase/supabase-js');
// require('dotenv').config({ path: '.env' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSettings() {
    console.log("Checking settings table...");

    // 1. Get a company ID (randomly pick one since we don't know the user's active one, or list all)
    const { data: companies, error: compError } = await supabase
        .from('hub_companies')
        .select('id, trade_name')
        .limit(1);

    if (compError) {
        console.error("Error fetching companies:", compError);
        return;
    }

    if (!companies || companies.length === 0) {
        console.log("No companies found.");
        return;
    }

    const companyId = companies[0].id; // Assumption: development env has few companies
    console.log(`Checking settings for company: ${companies[0].trade_name} (${companyId})`);

    const { data: settings, error: settingsError } = await supabase
        .from('mod_comercial_vendas_quotation_settings')
        .select('*')
        .eq('hub_company_id', companyId);

    if (settingsError) {
        console.error("Error fetching settings:", settingsError);
    } else {
        console.log("Settings found:", settings);
    }
}

checkSettings();
