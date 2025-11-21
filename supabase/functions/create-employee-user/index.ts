import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { email, name, companyId, role } = await req.json();

    if (!email || !name || !companyId || !role) {
      return new Response(
        JSON.stringify({ error: 'Email, nome, empresa e função são obrigatórios' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Generate temporary password
    const tempPassword = `Temp${Math.random().toString(36).slice(-8)}!`;

    // Create user with admin client
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        name
      }
    });

    if (authError) {
      console.error('Error creating user:', authError);
      return new Response(
        JSON.stringify({ error: `Erro ao criar usuário: ${authError.message}` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    if (!authData?.user?.id) {
      return new Response(
        JSON.stringify({ error: 'Falha ao obter ID do usuário criado' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    const userId = authData.user.id;

    // Create profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        user_id: userId,
        email,
        name,
        company_id: companyId,
        role,
        status: 'approved',
        is_active: true
      });

    if (profileError) {
      console.warn('Profile creation warning:', profileError);
      // Don't fail - might be created by trigger
    }

    // Sync to user_roles
    await supabaseAdmin
      .from('user_roles')
      .upsert({
        user_id: userId,
        role
      }, {
        onConflict: 'user_id,role'
      });

    // Sync to core_user_companies
    await supabaseAdmin
      .from('core_user_companies')
      .upsert({
        user_id: userId,
        company_id: companyId,
        is_default: true
      }, {
        onConflict: 'user_id,company_id'
      });

    return new Response(
      JSON.stringify({ 
        success: true,
        user_id: userId,
        email,
        name
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
