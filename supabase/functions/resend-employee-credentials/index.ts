import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface ResendCredentialsRequest {
  employeeId: string;
  companyId: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[resend-employee-credentials] 🚀 Iniciando reenvio de credenciais');

    const { employeeId, companyId }: ResendCredentialsRequest = await req.json();

    if (!employeeId || !companyId) {
      throw new Error('employeeId e companyId são obrigatórios');
    }

    console.log('[resend-employee-credentials] 📋 Parâmetros:', { employeeId, companyId });

    // Criar cliente Supabase com privilégios de admin
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Buscar dados do funcionário
    const { data: employee, error: employeeError } = await supabase
      .from('mod_rh_funcionarios')
      .select('*')
      .eq('id', employeeId)
      .eq('hub_company_id', companyId)
      .single();

    if (employeeError || !employee) {
      console.error('[resend-employee-credentials] ❌ Funcionário não encontrado:', employeeError);
      throw new Error('Funcionário não encontrado');
    }

    if (!employee.email) {
      throw new Error('Funcionário não possui e-mail cadastrado');
    }

    if (!employee.user_id) {
      throw new Error('Funcionário não possui acesso ao sistema');
    }

    console.log('[resend-employee-credentials] 👤 Funcionário encontrado:', {
      name: employee.name,
      email: employee.email,
    });

    // Gerar nova senha temporária
    const tempPassword = `Temp${Math.random().toString(36).slice(2, 10)}!`;

    // Atualizar senha do usuário
    const { error: updatePasswordError } = await supabase.auth.admin.updateUserById(
      employee.user_id,
      { password: tempPassword }
    );

    if (updatePasswordError) {
      console.error('[resend-employee-credentials] ❌ Erro ao atualizar senha:', updatePasswordError);
      throw new Error('Erro ao atualizar senha do usuário');
    }

    console.log('[resend-employee-credentials] 🔐 Senha atualizada com sucesso');

    // Enviar email usando importação dinâmica do Resend
    let emailSent = false;
    let emailError: string | null = null;

    try {
      const { Resend } = await import('npm:resend@4.0.0');
      const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

      const { error: sendError } = await resend.emails.send({
        from: 'Sistema de RH <onboarding@resend.dev>',
        to: [employee.email],
        subject: 'Reenvio de Credenciais de Acesso',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #2563eb;">Reenvio de Credenciais de Acesso</h1>
            <p>Olá <strong>${employee.name}</strong>,</p>
            <p>Conforme solicitado, seguem suas credenciais de acesso ao sistema:</p>
            
            <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 5px 0;"><strong>E-mail:</strong> ${employee.email}</p>
              <p style="margin: 5px 0;"><strong>Senha temporária:</strong> <code style="background-color: #fff; padding: 5px 10px; border-radius: 4px;">${tempPassword}</code></p>
              <p style="margin: 5px 0;"><strong>Função:</strong> ${employee.role}</p>
            </div>

            <p style="color: #dc2626; font-weight: bold;">⚠️ IMPORTANTE:</p>
            <ul style="color: #374151;">
              <li>Esta é uma nova senha temporária gerada para você</li>
              <li>Por segurança, recomendamos alterar a senha no primeiro acesso</li>
              <li>Não compartilhe suas credenciais com outras pessoas</li>
            </ul>

            <p>Acesse o sistema através do link: <a href="${supabaseUrl}" style="color: #2563eb;">Acessar Sistema</a></p>
            
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 12px;">
              Este é um e-mail automático. Caso tenha dúvidas, entre em contato com o departamento de RH.
            </p>
          </div>
        `,
      });

      if (sendError) {
        console.error('[resend-employee-credentials] ❌ Erro ao enviar email:', sendError);
        emailError = sendError.message;
      } else {
        emailSent = true;
        console.log('[resend-employee-credentials] ✅ Email enviado com sucesso');
      }
    } catch (error) {
      console.error('[resend-employee-credentials] ❌ Erro no envio do email:', error);
      emailError = error.message;
    }

    // Registrar log do email
    const { data: lastLog } = await supabase
      .from('employee_credential_emails')
      .select('resend_count')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const resendCount = (lastLog?.resend_count || 0) + 1;

    const { error: logError } = await supabase
      .from('employee_credential_emails')
      .insert({
        employee_id: employeeId,
        employee_email: employee.email,
        employee_name: employee.name,
        status: emailSent ? 'sent' : 'failed',
        resend_count: resendCount,
        last_resent_at: new Date().toISOString(),
        error_message: emailError,
        company_id: companyId,
        hub_company_id: companyId,
      });

    if (logError) {
      console.error('[resend-employee-credentials] ⚠️ Erro ao registrar log:', logError);
    }

    return new Response(
      JSON.stringify({
        success: emailSent,
        message: emailSent
          ? 'Credenciais reenviadas com sucesso'
          : 'Senha atualizada mas houve erro no envio do email',
        resendCount,
        error: emailError,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: emailSent ? 200 : 500,
      }
    );
  } catch (error) {
    console.error('[resend-employee-credentials] ❌ Erro geral:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
