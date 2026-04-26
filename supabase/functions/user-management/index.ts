import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, userId, profileData, userData } = await req.json();

    switch (action) {
      case 'approve_user': {
        const { data, error } = await supabaseClient
          .from('profiles')
          .update({
            status: 'approved',
            approved_by: profileData.approved_by,
            approved_at: new Date().toISOString()
          })
          .eq('user_id', userId);

        if (error) throw error;

        console.log(`User ${userId} approved by ${profileData.approved_by}`);
        return new Response(JSON.stringify({ success: true, data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'reject_user': {
        const { data, error } = await supabaseClient
          .from('profiles')
          .update({
            status: 'rejected',
            approved_by: profileData.approved_by,
            approved_at: new Date().toISOString()
          })
          .eq('user_id', userId);

        if (error) throw error;

        console.log(`User ${userId} rejected by ${profileData.approved_by}`);
        return new Response(JSON.stringify({ success: true, data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'create': {
        const { email, name, company_id, role, status = 'approved', ...additionalData } = userData;

        // Generate a temporary password
        const tempPassword = `temp${Math.random().toString(36).slice(-8)}`;

        let authData: unknown = null;

        // Create auth user with email_exists handling
        try {
          const { data, error: authError } = await supabaseClient.auth.admin.createUser({
            email,
            password: tempPassword,
            email_confirm: true,
            user_metadata: {
              name
            }
          });

          if (authError) {
            // Handle email_exists gracefully
            if (authError.message?.includes('email address has already been registered') ||
                authError.message?.includes('email_exists') ||
                authError.status === 422) {
              console.log('⚠️ Email já existe, buscando usuário existente:', email);

              // Fetch existing profile by email
              const { data: existingProfile } = await supabaseClient
                .from('profiles')
                .select('user_id, company_id, status')
                .eq('email', email)
                .maybeSingle();

              if (existingProfile) {
                console.log('✅ Perfil existente encontrado:', existingProfile);

                // Case 1: Profile exists but company_id is null (pending user without company)
                if (!existingProfile.company_id) {
                  console.log('🔗 Anexando usuário à empresa:', company_id);
                  
                  // Update profile with company and approve
                  const { error: updateError } = await supabaseClient
                    .from('profiles')
                    .update({
                      company_id: company_id,
                      status: 'approved',
                      role: role
                    })
                    .eq('user_id', existingProfile.user_id);

                  if (updateError) {
                    console.error('❌ Erro ao anexar usuário à empresa:', updateError);
                    return new Response(JSON.stringify({
                      success: false,
                      error: `Erro ao vincular usuário: ${updateError.message}`
                    }), {
                      status: 500,
                      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    });
                  }

                  // Sync role to user_roles
                  await supabaseClient
                    .from('user_roles')
                    .upsert({
                      user_id: existingProfile.user_id,
                      role: role
                    }, {
                      onConflict: 'user_id,role'
                    });

                  authData = { user: { id: existingProfile.user_id } };
                  console.log('✅ Usuário anexado à empresa com sucesso');
                  
                } else if (existingProfile.company_id === company_id) {
                  // Case 2: Same company - reuse
                  authData = { user: { id: existingProfile.user_id } };
                  console.log('✅ Reutilizando usuário da mesma empresa:', existingProfile.user_id);
                  
                } else {
                  // Case 3: Different company - deny
                  return new Response(JSON.stringify({
                    success: false,
                    error: `Este e-mail já pertence a outra empresa. Use outro e-mail ou cadastre sem e-mail.`
                  }), {
                    status: 409,
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                  });
                }
              } else {
                // Email exists in auth but no profile
                return new Response(JSON.stringify({
                  success: false,
                  error: 'E-mail já registrado no sistema. Entre em contato com o suporte.'
                }), {
                  status: 409,
                  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                });
              }
            } else {
              // Other auth errors
              console.error('❌ Erro na criação do usuário (auth):', authError);
              return new Response(JSON.stringify({
                success: false,
                error: authError.message,
                code: authError.code || 'auth_error'
              }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              });
            }
          } else {
            authData = data;
          }
        } catch (authErr: unknown) {
          console.error('❌ Exceção ao criar usuário:', authErr);
          const msg = authErr instanceof Error ? authErr.message : 'Erro ao criar usuário';
          return new Response(JSON.stringify({
            success: false,
            error: msg
          }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const typedAuthData = authData as { user?: { id: string; [k: string]: unknown } } | null;
        if (!typedAuthData?.user?.id) {
          return new Response(JSON.stringify({
            success: false,
            error: 'Falha ao obter ID do usuário'
          }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Sanitize additional data: convert empty strings to null for database compatibility
        const sanitizedData: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(additionalData)) {
          if (value === '' || value === null || value === undefined) {
            sanitizedData[key] = null;
          } else if (key === 'salary' && typeof value === 'string') {
            // Convert salary string to number
            const numValue = Number(value);
            sanitizedData[key] = isNaN(numValue) ? null : numValue;
          } else {
            sanitizedData[key] = value;
          }
        }

        console.log('Sanitized data for profile update:', sanitizedData);

        // Update profile with all employee data
        const { data, error } = await supabaseClient
          .from('profiles')
          .update({
            name,
            company_id,
            role,
            status,
            ...sanitizedData
          })
          .eq('user_id', typedAuthData.user.id);

        if (error) {
          console.error('Profile update error:', error);
          return new Response(JSON.stringify({ 
            success: false, 
            error: error.message 
          }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Sync role to user_roles table for RLS consistency
        const { error: roleError } = await supabaseClient
          .from('user_roles')
          .upsert({
            user_id: typedAuthData.user.id,
            role: role
          }, {
            onConflict: 'user_id,role'
          });

        if (roleError) {
          console.warn('Warning: Failed to sync role to user_roles:', roleError);
          // Don't fail the whole operation, but log the issue
        }

        console.log(`Employee created: ${email} with role ${role} at company ${company_id}`);
        return new Response(JSON.stringify({ 
          success: true, 
          userId: typedAuthData.user.id,
          user: typedAuthData.user, 
          profile: data 
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'create_user': {
        const { email, password, ...profile } = profileData;

        // Create auth user
        const { data: authData, error: authError } = await supabaseClient.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            name: profile.name
          }
        });

        if (authError) throw authError;
        const typedAuthData = authData as unknown as { user: { id: string; [k: string]: unknown } };

        // Update profile with additional data
        const { data, error } = await supabaseClient
          .from('profiles')
          .update({
            company_id: profile.company_id,
            role: profile.role,
            status: profile.status || 'approved'
          })
          .eq('user_id', typedAuthData.user.id);

        if (error) throw error;

        // Sync role to user_roles table for RLS consistency
        const { error: roleError } = await supabaseClient
          .from('user_roles')
          .upsert({
            user_id: typedAuthData.user.id,
            role: profile.role
          }, {
            onConflict: 'user_id,role'
          });

        if (roleError) {
          console.warn('Warning: Failed to sync role to user_roles:', roleError);
        }

        console.log(`User created: ${email} with role ${profile.role}`);
        return new Response(JSON.stringify({ success: true, user: typedAuthData.user, profile: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'delete_user': {
        // Segurança: verificar se não está tentando deletar a si mesmo
        const { data: { user: currentUser } } = await supabaseClient.auth.getUser();
        if (currentUser?.id === userId) {
          throw new Error('Não é possível deletar seu próprio usuário');
        }

        // Segurança: verificar se não é superadmin
        const { data: profileCheck, error: profileCheckError } = await supabaseClient
          .from('profiles')
          .select('email')
          .eq('user_id', userId)
          .single();

        if (!profileCheckError && profileCheck?.email === 'gutorazevedo@gmail.com') {
          throw new Error('Não é possível deletar o superadmin');
        }

        // 0. Deletar registros de user_companies (foreign key block!)
        await supabaseClient
          .from('user_companies')
          .delete()
          .eq('user_id', userId);

        // 1. Deletar registros de employee_time_tracking
        await supabaseClient
          .from('employee_time_tracking')
          .delete()
          .eq('user_id', userId);

        // 2. Deletar registros de user_roles
        await supabaseClient
          .from('user_roles')
          .delete()
          .eq('user_id', userId);

        // 3. Deletar registros de interviews como entrevistador
        await supabaseClient
          .from('interviews')
          .delete()
          .eq('interviewer_id', userId);

        // 4. Atualizar conversas atribuídas (setar como null ao invés de deletar)
        await supabaseClient
          .from('conversations')
          .update({ assigned_to: null })
          .eq('assigned_to', userId);

        // 5. Atualizar leads atribuídos (setar como null)
        await supabaseClient
          .from('commercial_leads')
          .update({ owner_id: null })
          .eq('owner_id', userId);

        // 6. Deletar profile
        await supabaseClient
          .from('profiles')
          .delete()
          .eq('user_id', userId);

        // 7. Finalmente, deletar o usuário do auth
        const { data, error } = await supabaseClient.auth.admin.deleteUser(userId);

        if (error) throw error;

        console.log(`User ${userId} deleted successfully with all dependencies cleaned`);
        return new Response(JSON.stringify({ success: true, data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        throw new Error('Invalid action');
    }

  } catch (error) {
    console.error('Error in user-management function:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
