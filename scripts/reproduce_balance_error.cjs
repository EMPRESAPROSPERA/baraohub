const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Manual .env parsing
function loadEnv() {
    try {
        let envPath = path.resolve(__dirname, '../.env.local');
        if (!fs.existsSync(envPath)) {
            envPath = path.resolve(__dirname, '../.env');
            if (!fs.existsSync(envPath)) {
                console.warn('⚠️ .env(.local) not found at', envPath);
                return {};
            }
        }
        const content = fs.readFileSync(envPath, 'utf-8');
        const env = {};
        content.split('\n').forEach(line => {
            const match = line.match(/^([^=]+)=(.*)$/);
            if (match) {
                let value = match[2].trim();
                // Remove quotes if present
                if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                    value = value.slice(1, -1);
                }
                env[match[1].trim()] = value;
            }
        });
        return env;
    } catch (err) {
        console.error('❌ Error loading .env.local:', err);
        return {};
    }
}

const supabaseUrl = 'https://soaajmlthzewgdqlcwuj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNvYWFqbWx0aHpld2dkcWxjd3VqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcxNzEwNTUsImV4cCI6MjA3Mjc0NzA1NX0.QTTgyLaTAm-qm4wZerRSN9cKEhGRw9iasLQEd8uuQT8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDimensionBalanceInsert() {
    console.log('🚀 Testing Insert into vw_mod_stock_dimension_balances');

    // 1. Get a valid product ID
    const { data: product, error: productError } = await supabase
        .from('vw_mod_stock_catalog_items')
        .select('id, hub_company_id')
        .limit(1)
        .maybeSingle();

    if (productError || !product) {
        console.error('❌ Failed to fetch a product:', productError);
        return;
    }

    console.log(`📦 Using Product: ${product.id} (Company: ${product.hub_company_id})`);

    // 2. Try Insert with Dimensions
    const payload = {
        product_id: product.id,
        hub_company_id: product.hub_company_id,
        length: 300,        // 3m
        width: 15,          // 15cm
        thickness: 2.5,     // 2.5cm
        quantity: 10
    };

    console.log('📤 Sending Payload:', payload);

    const { data, error } = await supabase
        .from('vw_mod_stock_dimension_balances')
        .insert(payload)
        .select()
        .single();

    if (error) {
        console.error('❌ INSERT ERROR Details:', {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint
        });
    } else {
        console.log('✅ Success! Record inserted:', data);

        // Cleanup
        const { error: deleteError } = await supabase
            .from('vw_mod_stock_dimension_balances')
            .delete()
            .eq('id', data.id);

        if (deleteError) console.error('⚠️ Cleanup failed:', deleteError);
        else console.log('🧹 Cleanup done.');
    }
}

testDimensionBalanceInsert();
