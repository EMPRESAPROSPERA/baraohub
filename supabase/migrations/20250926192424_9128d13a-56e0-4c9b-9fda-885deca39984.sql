-- Corrigir ordem: primeiro remover constraints antigas, depois normalizar dados, por fim criar a nova FK

-- 1) Remover quaisquer FKs existentes no interviewer_id
ALTER TABLE public.interviews 
  DROP CONSTRAINT IF EXISTS fk_interviews_interviewer;
ALTER TABLE public.interviews 
  DROP CONSTRAINT IF EXISTS interviews_interviewer_id_fkey;

-- 2) Normalizar dados existentes
-- 2.1) Se interviewer_id estiver armazenando profiles.id, converte para profiles.user_id
UPDATE public.interviews i
SET interviewer_id = p.user_id
FROM public.profiles p
WHERE i.interviewer_id = p.id;

-- 2.2) Qualquer interviewer_id que não exista em profiles.user_id vira NULL
UPDATE public.interviews i
SET interviewer_id = NULL
WHERE interviewer_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.user_id = i.interviewer_id
  );

-- 3) Criar a FK correta referenciando profiles.user_id
ALTER TABLE public.interviews 
  ADD CONSTRAINT fk_interviews_interviewer 
  FOREIGN KEY (interviewer_id)
  REFERENCES public.core_profiles(user_id)
  ON DELETE SET NULL;