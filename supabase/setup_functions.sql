-- ============================================================
-- SAFE TO RE-RUN: Functions, Triggers & Policies Only
-- Run this in Supabase SQL Editor to ensure everything is set up
-- ============================================================

-- Auto-create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate trigger to ensure it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ============================================================
-- Vector similarity search function (RAG chat)
-- ============================================================
CREATE OR REPLACE FUNCTION match_concepts(
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  p_document_id uuid
)
RETURNS TABLE (
  id uuid,
  name text,
  short_description text,
  detailed_explanation text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.name,
    c.short_description,
    c.detailed_explanation,
    1 - (c.embedding <=> query_embedding) AS similarity
  FROM public.concepts c
  WHERE c.document_id = p_document_id
    AND c.embedding IS NOT NULL
    AND 1 - (c.embedding <=> query_embedding) > match_threshold
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ============================================================
-- Ensure RLS is enabled + policies exist
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.concepts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.misconceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_history ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (ignore errors if they don't exist)
DO $$ BEGIN
  DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can CRUD own documents" ON public.documents;
  DROP POLICY IF EXISTS "Users can CRUD own concepts" ON public.concepts;
  DROP POLICY IF EXISTS "Users can CRUD own relationships" ON public.relationships;
  DROP POLICY IF EXISTS "Users can CRUD own resources" ON public.learning_resources;
  DROP POLICY IF EXISTS "Users can CRUD own quizzes" ON public.quizzes;
  DROP POLICY IF EXISTS "Users can CRUD own quiz results" ON public.quiz_results;
  DROP POLICY IF EXISTS "Users can CRUD own misconceptions" ON public.misconceptions;
  DROP POLICY IF EXISTS "Users can CRUD own progress" ON public.learning_progress;
  DROP POLICY IF EXISTS "Users can CRUD own chat history" ON public.chat_history;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- Recreate all policies
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can CRUD own documents" ON public.documents FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own concepts" ON public.concepts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own relationships" ON public.relationships FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own resources" ON public.learning_resources FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own quizzes" ON public.quizzes FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own quiz results" ON public.quiz_results FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own misconceptions" ON public.misconceptions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own progress" ON public.learning_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can CRUD own chat history" ON public.chat_history FOR ALL USING (auth.uid() = user_id);

-- Storage bucket for PDFs
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false) ON CONFLICT DO NOTHING;
DROP POLICY IF EXISTS "Users can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own documents" ON storage.objects;
CREATE POLICY "Users can upload documents" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can view own documents" ON storage.objects FOR SELECT USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own documents" ON storage.objects FOR DELETE USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

SELECT 'Setup complete! All triggers, functions and policies are ready.' AS status;
