-- ============================================================
-- FIX SCHEMA: Change FK references from profiles to auth.users
-- This lets users upload documents immediately after signup
-- without needing a profile row to exist first
-- Run this in Supabase SQL Editor
-- ============================================================

-- Step 1: Drop old FK constraints on documents and concepts
ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_user_id_fkey;
ALTER TABLE public.concepts DROP CONSTRAINT IF EXISTS concepts_user_id_fkey;
ALTER TABLE public.relationships DROP CONSTRAINT IF EXISTS relationships_user_id_fkey;
ALTER TABLE public.quizzes DROP CONSTRAINT IF EXISTS quizzes_user_id_fkey;
ALTER TABLE public.quiz_results DROP CONSTRAINT IF EXISTS quiz_results_user_id_fkey;
ALTER TABLE public.misconceptions DROP CONSTRAINT IF EXISTS misconceptions_user_id_fkey;
ALTER TABLE public.learning_progress DROP CONSTRAINT IF EXISTS learning_progress_user_id_fkey;
ALTER TABLE public.chat_history DROP CONSTRAINT IF EXISTS chat_history_user_id_fkey;
ALTER TABLE public.learning_resources DROP CONSTRAINT IF EXISTS learning_resources_user_id_fkey;

-- Step 2: Re-add FKs pointing to auth.users instead of profiles
ALTER TABLE public.documents ADD CONSTRAINT documents_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.concepts ADD CONSTRAINT concepts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.relationships ADD CONSTRAINT relationships_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.quizzes ADD CONSTRAINT quizzes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.quiz_results ADD CONSTRAINT quiz_results_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.misconceptions ADD CONSTRAINT misconceptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.learning_progress ADD CONSTRAINT learning_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.chat_history ADD CONSTRAINT chat_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.learning_resources ADD CONSTRAINT learning_resources_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 3: Recreate the auto-profile trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Step 4: Drop and recreate match_concepts RPC (must drop first if return type changed)
DROP FUNCTION IF EXISTS match_concepts(vector, double precision, integer, uuid);
DROP FUNCTION IF EXISTS match_concepts(vector(768), float, int, uuid);

CREATE FUNCTION match_concepts(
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

SELECT 'FK fix complete! Users can now upload documents immediately after signup.' AS status;
