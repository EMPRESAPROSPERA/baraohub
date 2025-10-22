-- Ajuste do trigger para evitar duplicidade em hr_employees usando upsert por (company_id, email)
CREATE OR REPLACE FUNCTION public.sync_profile_to_hr_employee()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Quando um perfil é criado ou aprovado
  IF (TG_OP = 'INSERT' AND NEW.status = 'approved') OR 
     (TG_OP = 'UPDATE' AND (OLD.status IS DISTINCT FROM 'approved') AND NEW.status = 'approved') THEN

    -- Se possui e-mail, fazer UPSERT pela chave única (company_id, email)
    IF NEW.email IS NOT NULL THEN
      INSERT INTO public.hr_employees (
        company_id, user_id, name, email, role, hire_date, created_at, updated_at, is_archived
      ) VALUES (
        NEW.company_id, NEW.user_id, NEW.name, NEW.email, NEW.role::text, CURRENT_DATE, NOW(), NOW(), FALSE
      )
      ON CONFLICT (company_id, email) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        name = EXCLUDED.name,
        role = EXCLUDED.role,
        is_archived = FALSE,
        updated_at = NOW();
    ELSE
      -- Sem e-mail, manter verificação por user_id para não duplicar
      IF NOT EXISTS (
        SELECT 1 FROM public.hr_employees WHERE user_id = NEW.user_id
      ) THEN
        INSERT INTO public.hr_employees (
          company_id, user_id, name, email, role, hire_date, created_at, updated_at
        ) VALUES (
          NEW.company_id, NEW.user_id, NEW.name, NEW.email, NEW.role::text, CURRENT_DATE, NOW(), NOW()
        );
      END IF;
    END IF;
  END IF;

  -- Se o perfil for atualizado e estiver aprovado, sincronizar dados principais
  IF TG_OP = 'UPDATE' AND NEW.status = 'approved' THEN
    IF NEW.email IS NOT NULL THEN
      UPDATE public.hr_employees
      SET 
        name = NEW.name,
        email = NEW.email,
        role = NEW.role::text,
        updated_at = NOW()
      WHERE company_id = NEW.company_id AND email = NEW.email;
    ELSE
      UPDATE public.hr_employees
      SET 
        name = NEW.name,
        role = NEW.role::text,
        updated_at = NOW()
      WHERE user_id = NEW.user_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;