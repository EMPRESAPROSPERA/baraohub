
-- ============================================================
-- IA de Funções Madeiras: conversations, messages, feedback
-- ============================================================

-- 1. Conversations
CREATE TABLE public.madeiras_ai_conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  hub_company_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Nova conversa',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_madeiras_ai_conv_user_company
  ON public.madeiras_ai_conversations (user_id, hub_company_id, updated_at DESC);

ALTER TABLE public.madeiras_ai_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "madeiras_ai_conv_owner_select"
  ON public.madeiras_ai_conversations FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "madeiras_ai_conv_owner_insert"
  ON public.madeiras_ai_conversations FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "madeiras_ai_conv_owner_update"
  ON public.madeiras_ai_conversations FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "madeiras_ai_conv_owner_delete"
  ON public.madeiras_ai_conversations FOR DELETE
  USING (auth.uid() = user_id);

-- 2. Messages
CREATE TABLE public.madeiras_ai_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.madeiras_ai_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  title TEXT,
  entry_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_madeiras_ai_msg_conv
  ON public.madeiras_ai_messages (conversation_id, created_at);

ALTER TABLE public.madeiras_ai_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "madeiras_ai_msg_owner_select"
  ON public.madeiras_ai_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.madeiras_ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "madeiras_ai_msg_owner_insert"
  ON public.madeiras_ai_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.madeiras_ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "madeiras_ai_msg_owner_delete"
  ON public.madeiras_ai_messages FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.madeiras_ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- 3. Feedback
CREATE TABLE public.madeiras_ai_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES public.madeiras_ai_messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  hub_company_id UUID NOT NULL,
  entry_id TEXT,
  question TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('up','down')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id)
);

CREATE INDEX idx_madeiras_ai_fb_entry
  ON public.madeiras_ai_feedback (entry_id, rating);

ALTER TABLE public.madeiras_ai_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "madeiras_ai_fb_owner_select"
  ON public.madeiras_ai_feedback FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "madeiras_ai_fb_owner_insert"
  ON public.madeiras_ai_feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "madeiras_ai_fb_owner_update"
  ON public.madeiras_ai_feedback FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "madeiras_ai_fb_owner_delete"
  ON public.madeiras_ai_feedback FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Trigger: atualizar updated_at da conversation a cada nova mensagem
CREATE OR REPLACE FUNCTION public.touch_madeiras_ai_conversation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.madeiras_ai_conversations
     SET updated_at = now()
   WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_touch_madeiras_ai_conv
AFTER INSERT ON public.madeiras_ai_messages
FOR EACH ROW EXECUTE FUNCTION public.touch_madeiras_ai_conversation();
