-- Segurança no Supabase: liga o RLS em todas as tabelas do schema public, sem políticas.
-- Assim a API pública do Supabase (PostgREST, chaves anon/publishable) não lê nem grava nada.
-- A aplicação conecta como "postgres" pelo Prisma, que não é afetado pelo RLS.
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
