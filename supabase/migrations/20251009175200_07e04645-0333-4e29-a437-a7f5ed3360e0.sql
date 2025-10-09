-- Criar perfil para thaliaberna@gmail.com
INSERT INTO public.profiles (user_id, email, name, status, role, company_id)
VALUES (
  '9b805071-1a73-4f3e-82de-4cd1f2537e3f',
  'thaliaberna@gmail.com',
  'Thalia Berna',
  'approved',
  'colaborador',
  (SELECT id FROM public.companies WHERE code = 'MOVEIS' LIMIT 1)
)
ON CONFLICT (user_id) DO UPDATE SET
  status = 'approved',
  company_id = (SELECT id FROM public.companies WHERE code = 'MOVEIS' LIMIT 1);

-- Criar role na tabela user_roles
INSERT INTO public.user_roles (user_id, role)
VALUES (
  '9b805071-1a73-4f3e-82de-4cd1f2537e3f',
  'colaborador'
)
ON CONFLICT (user_id, role) DO NOTHING;