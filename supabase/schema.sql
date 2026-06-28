-- ============================================================
-- AI Knowledge Galaxy — Complete Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================================
-- TABLE: profiles (extends Supabase auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  total_documents INT DEFAULT 0,
  total_concepts INT DEFAULT 0,
  total_quizzes INT DEFAULT 0,
  streak_days INT DEFAULT 0,
  last_active TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABLE: documents
-- ============================================================
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT,
  file_url TEXT,
  storage_path TEXT,
  status TEXT DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'error')),
  page_count INT,
  word_count INT,
  raw_text TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_user_id ON public.documents(user_id);
CREATE INDEX idx_documents_status ON public.documents(status);

-- ============================================================
-- TABLE: concepts (knowledge nodes = planets)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.concepts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  short_description TEXT,
  detailed_explanation TEXT,
  examples TEXT[],
  real_world_uses TEXT[],
  importance_score FLOAT DEFAULT 0.5 CHECK (importance_score >= 0 AND importance_score <= 1),
  cluster_group TEXT,
  position_x FLOAT DEFAULT 0,
  position_y FLOAT DEFAULT 0,
  position_z FLOAT DEFAULT 0,
  color TEXT DEFAULT '#00E5FF',
  size FLOAT DEFAULT 1.0,
  planet_type TEXT DEFAULT 'standard' CHECK (planet_type IN ('standard', 'moon', 'giant', 'dwarf')),
  mastery_status TEXT DEFAULT 'not_started' CHECK (mastery_status IN ('not_started', 'learning', 'weak', 'mastered')),
  embedding vector(768),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_concepts_document_id ON public.concepts(document_id);
CREATE INDEX idx_concepts_user_id ON public.concepts(user_id);
CREATE INDEX idx_concepts_mastery ON public.concepts(mastery_status);

-- ============================================================
-- TABLE: relationships (edges between concepts)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_concept_id UUID NOT NULL REFERENCES public.concepts(id) ON DELETE CASCADE,
  target_concept_id UUID NOT NULL REFERENCES public.concepts(id) ON DELETE CASCADE,
  relationship_type TEXT NOT NULL CHECK (relationship_type IN ('depends_on', 'related_to', 'part_of', 'prerequisite_of', 'leads_to', 'contrasts_with')),
  strength FLOAT DEFAULT 0.5 CHECK (strength >= 0 AND strength <= 1),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_relationships_document_id ON public.relationships(document_id);
CREATE INDEX idx_relationships_source ON public.relationships(source_concept_id);
CREATE INDEX idx_relationships_target ON public.relationships(target_concept_id);

-- ============================================================
-- TABLE: learning_resources
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  concept_id UUID NOT NULL REFERENCES public.concepts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('youtube', 'article', 'course', 'documentation', 'research_paper', 'book')),
  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  platform TEXT,
  author TEXT,
  duration TEXT,
  difficulty_level TEXT CHECK (difficulty_level IN ('beginner', 'intermediate', 'advanced')),
  is_free BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_resources_concept_id ON public.learning_resources(concept_id);

-- ============================================================
-- TABLE: quizzes
-- ============================================================
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  quiz_type TEXT NOT NULL CHECK (quiz_type IN ('mcq', 'short_answer', 'viva', 'mixed')),
  questions JSONB NOT NULL DEFAULT '[]',
  total_questions INT DEFAULT 0,
  time_limit_minutes INT DEFAULT 15,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_quizzes_document_id ON public.quizzes(document_id);
CREATE INDEX idx_quizzes_user_id ON public.quizzes(user_id);

-- ============================================================
-- TABLE: quiz_results
-- ============================================================
CREATE TABLE IF NOT EXISTS public.quiz_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '[]',
  score FLOAT NOT NULL DEFAULT 0,
  total_score FLOAT NOT NULL DEFAULT 0,
  percentage FLOAT NOT NULL DEFAULT 0,
  time_taken_seconds INT,
  weak_areas TEXT[],
  strong_areas TEXT[],
  improvement_suggestions TEXT,
  feedback JSONB DEFAULT '{}',
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_quiz_results_user_id ON public.quiz_results(user_id);
CREATE INDEX idx_quiz_results_quiz_id ON public.quiz_results(quiz_id);

-- ============================================================
-- TABLE: misconceptions
-- ============================================================
CREATE TABLE IF NOT EXISTS public.misconceptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  concept_id UUID REFERENCES public.concepts(id) ON DELETE SET NULL,
  quiz_result_id UUID REFERENCES public.quiz_results(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  user_answer TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  misconception_type TEXT CHECK (misconception_type IN ('incorrect', 'partial', 'common_error', 'confusion')),
  why_wrong TEXT,
  correct_explanation TEXT,
  suggested_topics TEXT[],
  is_resolved BOOLEAN DEFAULT FALSE,
  severity TEXT DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_misconceptions_user_id ON public.misconceptions(user_id);
CREATE INDEX idx_misconceptions_concept_id ON public.misconceptions(concept_id);
CREATE INDEX idx_misconceptions_resolved ON public.misconceptions(is_resolved);

-- ============================================================
-- TABLE: learning_progress
-- ============================================================
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  concept_id UUID NOT NULL REFERENCES public.concepts(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'not_started' CHECK (status IN ('not_started', 'learning', 'weak', 'mastered')),
  time_spent_seconds INT DEFAULT 0,
  views_count INT DEFAULT 0,
  quiz_attempts INT DEFAULT 0,
  quiz_best_score FLOAT DEFAULT 0,
  last_studied TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, concept_id)
);

CREATE INDEX idx_progress_user_id ON public.learning_progress(user_id);
CREATE INDEX idx_progress_document_id ON public.learning_progress(document_id);
CREATE INDEX idx_progress_status ON public.learning_progress(status);

-- ============================================================
-- TABLE: chat_history
-- ============================================================
CREATE TABLE IF NOT EXISTS public.chat_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  session_id UUID DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  sources JSONB DEFAULT '[]',
  tokens_used INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_user_id ON public.chat_history(user_id);
CREATE INDEX idx_chat_document_id ON public.chat_history(document_id);
CREATE INDEX idx_chat_session ON public.chat_history(session_id);

-- ============================================================
-- FUNCTION: Auto-create profile on signup
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- FUNCTION: Update updated_at timestamp
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_timestamp BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_documents_timestamp BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_concepts_timestamp BEFORE UPDATE ON public.concepts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_progress_timestamp BEFORE UPDATE ON public.learning_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================================
-- FUNCTION: Vector similarity search for RAG
-- ============================================================
CREATE OR REPLACE FUNCTION match_concepts(
  query_embedding vector(768),
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 5,
  p_document_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  detailed_explanation TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.name,
    c.detailed_explanation,
    1 - (c.embedding <=> query_embedding) AS similarity
  FROM public.concepts c
  WHERE
    c.embedding IS NOT NULL
    AND (p_document_id IS NULL OR c.document_id = p_document_id)
    AND 1 - (c.embedding <=> query_embedding) > match_threshold
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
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

-- Profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Documents
CREATE POLICY "Users can CRUD own documents" ON public.documents FOR ALL USING (auth.uid() = user_id);

-- Concepts
CREATE POLICY "Users can CRUD own concepts" ON public.concepts FOR ALL USING (auth.uid() = user_id);

-- Relationships
CREATE POLICY "Users can CRUD own relationships" ON public.relationships FOR ALL USING (auth.uid() = user_id);

-- Learning Resources
CREATE POLICY "Users can CRUD own resources" ON public.learning_resources FOR ALL USING (auth.uid() = user_id);

-- Quizzes
CREATE POLICY "Users can CRUD own quizzes" ON public.quizzes FOR ALL USING (auth.uid() = user_id);

-- Quiz Results
CREATE POLICY "Users can CRUD own quiz results" ON public.quiz_results FOR ALL USING (auth.uid() = user_id);

-- Misconceptions
CREATE POLICY "Users can CRUD own misconceptions" ON public.misconceptions FOR ALL USING (auth.uid() = user_id);

-- Learning Progress
CREATE POLICY "Users can CRUD own progress" ON public.learning_progress FOR ALL USING (auth.uid() = user_id);

-- Chat History
CREATE POLICY "Users can CRUD own chat history" ON public.chat_history FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- STORAGE BUCKET
-- ============================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false) ON CONFLICT DO NOTHING;

CREATE POLICY "Users can upload documents" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can view own documents" ON storage.objects FOR SELECT USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own documents" ON storage.objects FOR DELETE USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
