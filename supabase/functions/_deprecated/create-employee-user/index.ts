import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('🚀 create-employee-user function started');
    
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
    console.log('📝 Received data:', { email, name, companyId, role });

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

    // Send welcome email with credentials (non-blocking)
    const sendWelcomeEmail = async (): Promise<boolean> => {
      try {
        const resendApiKey = Deno.env.get('RESEND_API_KEY');
        if (!resendApiKey) {
          console.warn('⚠️ RESEND_API_KEY not configured, skipping welcome email');
          return false;
        }

        // Dynamic import to avoid blocking if Resend fails to load
        const { Resend } = await import('npm:resend@4.0.0');
        const resend = new Resend(resendApiKey);

        const emailHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
              .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10b981; }
              .credential-item { margin: 10px 0; }
              .credential-label { font-weight: bold; color: #059669; }
              .credential-value { font-family: monospace; background: #f3f4f6; padding: 8px 12px; border-radius: 4px; display: inline-block; margin-top: 5px; }
              .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb; color: #6b7280; font-size: 14px; }
              .button { background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 20px 0; }
              .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 Bem-vindo(a) ao Barão Hub!</h1>
              </div>
              <div class="content">
                <h2>Olá, ${name}!</h2>
                <p>Sua conta foi criada com sucesso no sistema Barão Hub. Abaixo estão suas credenciais de acesso:</p>
                
                <div class="credentials">
                  <div class="credential-item">
                    <div class="credential-label">📧 Email:</div>
                    <div class="credential-value">${email}</div>
                  </div>
                  <div class="credential-item">
                    <div class="credential-label">🔑 Senha temporária:</div>
                    <div class="credential-value">${tempPassword}</div>
                  </div>
                  <div class="credential-item">
                    <div class="credential-label">👤 Função no Sistema:</div>
                    <div class="credential-value">${role}</div>
                  </div>
                </div>

                <div class="warning">
                  <strong>⚠️ Importante:</strong> Por motivos de segurança, recomendamos que você altere sua senha no primeiro acesso ao sistema.
                </div>

                <div style="text-align: center;">
                  <a href="${Deno.env.get('SUPABASE_URL')?.replace('/rest/v1', '') || 'https://seu-projeto.lovableproject.com'}" class="button">
                    Acessar o Sistema
                  </a>
                </div>

                <h3>Próximos passos:</h3>
                <ol>
                  <li>Acesse o sistema usando o link acima</li>
                  <li>Faça login com o email e senha temporária fornecidos</li>
                  <li>Altere sua senha para uma de sua preferência</li>
                  <li>Complete seu perfil com informações adicionais</li>
                </ol>

                <p>Se você tiver alguma dúvida ou precisar de ajuda, entre em contato com o departamento de RH.</p>
              </div>
              <div class="footer">
                <p><strong>Barão Hub</strong> - Sistema Integrado de Gestão</p>
                <p>Este é um email automático, por favor não responda.</p>
              </div>
            </div>
          </body>
          </html>
        `;

        const { error: emailError } = await resend.emails.send({
          from: 'Barão Hub <onboarding@resend.dev>',
          to: [email],
          subject: '🎉 Bem-vindo(a) ao Barão Hub - Suas Credenciais de Acesso',
          html: emailHtml,
        });

        if (emailError) {
          console.error('❌ Failed to send welcome email:', emailError);
          return false;
        } else {
          console.log('✅ Welcome email sent successfully to:', email);
          return true;
        }
      } catch (emailError) {
        console.error('❌ Error sending welcome email:', emailError);
        return false;
      }
    };

    // Send email asynchronously and log to database (don't wait for it)
    sendWelcomeEmail().then(async (emailSent) => {
      // Log email attempt to database
      try {
        // First, get the hr_employee id for this user
        const { data: hrEmployee } = await supabaseAdmin
          .from('mod_rh_funcionarios')
          .select('id')
          .eq('user_id', userId)
          .eq('hub_company_id', companyId)
          .single();

        if (hrEmployee) {
          await supabaseAdmin
            .from('employee_credential_emails')
            .insert({
              employee_id: hrEmployee.id,
              employee_email: email,
              employee_name: name,
              status: emailSent ? 'sent' : 'failed',
              resend_count: 0,
              company_id: companyId,
              hub_company_id: companyId,
              created_by: userId,
            });
        }
      } catch (logError) {
        console.error('⚠️ Failed to log email send:', logError);
      }
    }).catch(err => console.error('Email send failed:', err));

    console.log('✅ User created successfully, returning response');
    
    return new Response(
      JSON.stringify({ 
        success: true,
        user_id: userId,
        email,
        name,
        message: 'Usuário criado com sucesso. Email de boas-vindas será enviado em breve.'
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
